const db = require("../config/db");
const live = require("../realtime");
const { refund } = require("./refund");

const q = async (sql, p) => (await db.query(sql, p)).rows;
const notify = (userId, title, message) =>
  q("INSERT INTO notifications (user_id, title, message) VALUES ($1,$2,$3)", [
    userId,
    title,
    message,
  ]);

let cachedMeta = null;

async function getBookingsMeta() {
  if (cachedMeta) return cachedMeta;

  const cols = await q(
    `SELECT column_name, udt_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name = 'bookings'`
  );
  const byName = new Map(cols.map((c) => [c.column_name, c.udt_name]));

  const statusCol = byName.has("booking_status")
    ? "booking_status"
    : byName.has("status")
      ? "status"
      : "booking_status";

  const statusUdt = byName.get(statusCol);
  const enumRows = statusUdt
    ? await q(
        `SELECT e.enumlabel
         FROM pg_type t
         JOIN pg_enum e ON e.enumtypid = t.oid
         JOIN pg_namespace n ON n.oid = t.typnamespace
         WHERE n.nspname = 'public' AND t.typname = $1
         ORDER BY e.enumsortorder`,
        [statusUdt]
      )
    : [];

  const labels = enumRows.map((r) => r.enumlabel);
  const pick = (candidates, fallback) => {
    for (const cand of candidates) {
      const exact = labels.find((l) => l === cand);
      if (exact) return exact;
    }
    for (const cand of candidates) {
      const ci = labels.find((l) => l.toLowerCase() === cand.toLowerCase());
      if (ci) return ci;
    }
    return fallback;
  };

  const timeCols = ["scheduled_at", "booking_time", "created_at"].filter((c) => byName.has(c));
  const timeExpr =
    timeCols.length > 0
      ? `GREATEST(${timeCols.map((c) => `${c}::timestamptz`).join(", ")})`
      : "now()";

  cachedMeta = {
    statusCol,
    hasCancelReason: byName.has("cancel_reason"),
    timeExpr,
    labels: {
      pending: pick(["Pending", "pending"], "Pending"),
      accepted: pick(["Accepted", "accepted"], "Accepted"),
      ongoing: pick(["Ongoing", "ongoing", "Active", "active"], "Ongoing"),
      cancelled: pick(["Cancelled", "Canceled", "cancelled", "canceled"], "Cancelled"),
    },
  };

  return cachedMeta;
}

async function cancelAndTell(rides, reason) {
  for (const ride of rides) {
    await refund(ride.id);
    await notify(ride.user_id, "Ride cancel", `Ride #${ride.id}: ${reason}`);
    live.rideChanged(ride);
  }
}

// driver na mile to Pending ride khatam
async function expirePending() {
  const meta = await getBookingsMeta();
  const { statusCol, hasCancelReason, timeExpr, labels } = meta;
  const minutes = Number(process.env.PENDING_MINUTES) || 15;

  const setClause = hasCancelReason
    ? `${statusCol} = $2, cancel_reason = 'Koi driver nahi mila'`
    : `${statusCol} = $2`;

  const rides = await q(
    `UPDATE bookings
     SET ${setClause}
     WHERE ${statusCol} = $1
       AND ${timeExpr} < now() - make_interval(mins => $3)
     RETURNING *`,
    [labels.pending, labels.cancelled, minutes]
  );
  await cancelAndTell(rides, "Koi driver nahi mila");
}

// block hone par uski chalu rides atki na rahen
async function releaseBlocked(userId) {
  const meta = await getBookingsMeta();
  const { statusCol, hasCancelReason, labels } = meta;

  const reopened = await q(
    `UPDATE bookings
     SET ${statusCol} = $2,
         driver_id = NULL,
         start_otp = NULL
     WHERE ${statusCol} = $3
       AND driver_id IN (SELECT id FROM drivers WHERE user_id = $1)
     RETURNING *`,
    [userId, labels.pending, labels.accepted]
  );
  for (const ride of reopened) {
    await notify(ride.user_id, "Naya driver dhoondh rahe hain", `Ride #${ride.id}`);
    live.rideChanged(ride, true);
  }

  const stopSet = hasCancelReason
    ? `${statusCol} = $2, cancel_reason = 'Account block hua'`
    : `${statusCol} = $2`;

  const stopped = await q(
    `UPDATE bookings
     SET ${stopSet}
     WHERE (${statusCol} = $3 AND driver_id IN (SELECT id FROM drivers WHERE user_id = $1))
        OR (${statusCol}::text = ANY($4::text[]) AND user_id = $1)
     RETURNING *`,
    [userId, labels.cancelled, labels.ongoing, [labels.pending, labels.accepted]]
  );
  await cancelAndTell(stopped, "Ride admin ne band ki");
}

module.exports = { expirePending, releaseBlocked };