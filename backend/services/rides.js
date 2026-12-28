const db = require("../config/db");
const live = require("../realtime");
const { refund } = require("./refund");

const q = async (sql, p) => (await db.query(sql, p)).rows;
const notify = (userId, title, message) => q("INSERT INTO notifications (user_id, title, message) VALUES ($1,$2,$3)", [userId, title, message]);

async function cancelAndTell(rides, reason) {
  for (const ride of rides) {
    await refund(ride.id);
    await notify(ride.user_id, "Ride cancel", `Ride #${ride.id}: ${reason}`);
    live.rideChanged(ride);
  }
}

// driver na mile to Pending ride khatam
async function expirePending() {
  const minutes = Number(process.env.PENDING_MINUTES) || 15;
  const rides = await q(`UPDATE bookings SET booking_status='Cancelled', cancel_reason='Koi driver nahi mila'
    WHERE booking_status='Pending'
      AND GREATEST(COALESCE(scheduled_at, booking_time::timestamptz), booking_time::timestamptz) < now() - make_interval(mins => $1) RETURNING *`, [minutes]);
  await cancelAndTell(rides, "Koi driver nahi mila");
}

// block hone par uski chalu rides atki na rahen
async function releaseBlocked(userId) {
  const reopened = await q(`UPDATE bookings SET booking_status='Pending', driver_id=NULL, start_otp=NULL, booking_time=CURRENT_TIMESTAMP
    WHERE booking_status='Accepted' AND driver_id IN (SELECT id FROM drivers WHERE user_id=$1) RETURNING *`, [userId]);
  for (const ride of reopened) {
    await notify(ride.user_id, "Naya driver dhoondh rahe hain", `Ride #${ride.id}`);
    live.rideChanged(ride, true);
  }
  const stopped = await q(`UPDATE bookings SET booking_status='Cancelled', cancel_reason='Account block hua'
    WHERE (booking_status='Ongoing' AND driver_id IN (SELECT id FROM drivers WHERE user_id=$1))
       OR (booking_status IN ('Pending','Accepted') AND user_id=$1) RETURNING *`, [userId]);
  await cancelAndTell(stopped, "Ride admin ne band ki");
}

module.exports = { expirePending, releaseBlocked };
