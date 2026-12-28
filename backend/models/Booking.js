const db = require("../config/db");
const { randomInt } = require("crypto");
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const ACTIVE = "('Pending','Accepted','Ongoing')";
const WITH_DRIVER = `SELECT b.*, u.name AS driver_name, u.phone AS driver_phone, d.current_latitude AS driver_lat, d.current_longitude AS driver_lng,
  (SELECT vehicle_number FROM vehicles v WHERE v.driver_id=d.id ORDER BY (lower(v.vehicle_type)=lower(b.cab_type)) DESC, v.id DESC LIMIT 1) AS vehicle_number,
  EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id=b.id) AS reviewed
  FROM bookings b LEFT JOIN drivers d ON d.id=b.driver_id LEFT JOIN users u ON u.id=d.user_id`;

// ek customer ki ek hi active ride: lock ke andar check + insert
const NEAR = `EXISTS (SELECT 1 FROM drivers d WHERE d.id=$1 AND d.verified AND d.availability
  AND EXISTS (SELECT 1 FROM vehicles v WHERE v.driver_id=d.id AND v.is_active IS NOT FALSE AND v.approved AND lower(v.vehicle_type)=lower(b.cab_type))
  AND (b.scheduled_at IS NULL OR b.scheduled_at <= now() + interval '30 minutes')
  AND (b.pickup_latitude IS NULL
    OR now() - COALESCE(b.scheduled_at - interval '30 minutes', b.booking_time::timestamptz) > interval '3 minutes'
    OR 6371 * 2 * asin(sqrt(power(sin(radians(b.pickup_latitude - d.current_latitude)/2),2)
      + cos(radians(d.current_latitude)) * cos(radians(b.pickup_latitude)) * power(sin(radians(b.pickup_longitude - d.current_longitude)/2),2))) <= $2))`;
const KM = () => Number(process.env.MATCH_KM) || 10;

const createBooking = async (userId, b) => {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [userId]);
    // chalu ride, ya naye samay ke 60 minute ke andar wali Pending ride ho to hi roko
    const busy = await client.query(`SELECT 1 FROM bookings WHERE user_id=$1 AND (booking_status IN ('Accepted','Ongoing')
      OR (booking_status='Pending' AND abs(extract(epoch FROM COALESCE(scheduled_at, now()) - COALESCE($2::timestamptz, now()))) < 3600))`,
      [userId, b.scheduledAt || null]);
    const stop = (message) => Object.assign(new Error(message), { status: 409, expose: true });
    if (b.scheduledAt) {
      const upcoming = await client.query("SELECT COUNT(*)::int AS n FROM bookings WHERE user_id=$1 AND booking_status='Pending' AND scheduled_at > now()", [userId]);
      if (upcoming.rows[0].n >= 3) throw stop("Ek saath 3 se zyada scheduled ride nahi ho sakti");
    }
    if (b.promo) {
      const used = await client.query("SELECT 1 FROM bookings WHERE user_id=$1 AND promo_code=$2 AND booking_status<>'Cancelled'", [userId, b.promo]);
      if (used.rows.length) throw stop("Promo code use ho chuka hai");
    }
    // online payment chalu ho to pehle purani completed ride ka payment
    if (process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") && process.env.RAZORPAY_KEY_SECRET) {
      const due = await client.query(`SELECT b.id FROM bookings b WHERE b.user_id=$1 AND b.booking_status='Completed'
        AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.booking_id=b.id AND p.payment_status::text='Success') ORDER BY b.id LIMIT 1`, [userId]);
      if (due.rows.length) throw stop(`Pehle ride #${due.rows[0].id} ka payment karo (Dashboard > Payment / Receipt)`);
    }
    let row = null;
    if (!busy.rows.length) {
      row = (await client.query(
        `INSERT INTO bookings (user_id,pickup_location,drop_location,pickup_latitude,pickup_longitude,drop_latitude,drop_longitude,cab_type,distance_km,estimated_fare,scheduled_at,promo_code,discount,surge)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [userId, b.pickupLocation, b.dropLocation, b.pickup.lat, b.pickup.lng, b.drop.lat, b.drop.lng, b.cabType, b.distanceKm, b.fare, b.scheduledAt || null, b.promo, b.discount, b.surge]
      )).rows[0];
    }
    await client.query("COMMIT");
    return row;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
};

const getBookingsByUser = (userId, status, limit, offset) =>
  q(`${WITH_DRIVER} WHERE b.user_id=$1 AND ($2::text IS NULL OR b.booking_status::text=$2) ORDER BY b.booking_time DESC, b.id DESC LIMIT $3 OFFSET $4`,
    [userId, status, limit, offset]);
const countByUser = async (userId, status) =>
  Number((await q("SELECT COUNT(*) FROM bookings WHERE user_id=$1 AND ($2::text IS NULL OR booking_status::text=$2)", [userId, status]))[0].count);
const getBooking = async (id) => (await q(`${WITH_DRIVER} WHERE b.id=$1`, [id]))[0];
const getStats = async (userId) => {
  const [s] = await q(`SELECT COUNT(*)::int AS total,
    COUNT(*) FILTER (WHERE booking_status='Completed')::int AS completed,
    COALESCE(SUM(estimated_fare) FILTER (WHERE booking_status='Completed'),0)::float AS spent
    FROM bookings WHERE user_id=$1`, [userId]);
  const [active] = await q(`${WITH_DRIVER} WHERE b.user_id=$1 AND b.booking_status IN ${ACTIVE}
    ORDER BY (b.scheduled_at IS NOT NULL AND b.scheduled_at > now() + interval '60 minutes'), b.id DESC LIMIT 1`, [userId]);
  return { ...s, active: active || null };
};
const cancelBooking = async (id, userId, reason) =>
  (await q("UPDATE bookings SET booking_status='Cancelled', cancel_reason=$3 WHERE id=$1 AND user_id=$2 AND booking_status IN ('Pending','Accepted') RETURNING *", [id, userId, reason]))[0];
// ek driver ki ek hi active ride; driver row lock karke, taaki do request ek saath na nikle
const assignDriverToBooking = async (id, driverId) => {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT 1 FROM drivers WHERE id=$1 FOR UPDATE", [driverId]);
    const { rows } = await client.query(`UPDATE bookings b SET driver_id=$1, booking_status='Accepted', start_otp=$4 WHERE id=$3 AND booking_status='Pending' AND ${NEAR}
      AND NOT EXISTS (SELECT 1 FROM bookings WHERE driver_id=$1 AND booking_status IN ('Accepted','Ongoing')) RETURNING *`,
      [driverId, KM(), id, String(randomInt(1000, 10000))]);
    await client.query("COMMIT");
    return rows[0];
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
};
const releaseRide = async (id, driverId) =>
  (await q("UPDATE bookings SET booking_status='Pending', driver_id=NULL, start_otp=NULL, booking_time=CURRENT_TIMESTAMP WHERE id=$1 AND driver_id=$2 AND booking_status='Accepted' RETURNING *", [id, driverId]))[0];
const startRide = async (id, driverId, otp) =>
  (await q("UPDATE bookings SET booking_status='Ongoing', ride_start_time=CURRENT_TIMESTAMP WHERE id=$1 AND driver_id=$2 AND booking_status='Accepted' AND start_otp=$3 RETURNING *", [id, driverId, otp]))[0];
const completeRide = async (id, driverId) =>
  (await q("UPDATE bookings SET booking_status='Completed', ride_end_time=CURRENT_TIMESTAMP WHERE id=$1 AND driver_id=$2 AND booking_status='Ongoing' RETURNING *", [id, driverId]))[0];
const getPendingBookings = (driverId) => q(`SELECT b.* FROM bookings b WHERE b.booking_status='Pending' AND ${NEAR} ORDER BY b.booking_time DESC`, [driverId, KM()]);
const getBookingsByDriver = (driverId) => q("SELECT * FROM bookings WHERE driver_id=$1 ORDER BY booking_time DESC", [driverId]);
module.exports = { createBooking, getBookingsByUser, countByUser, getBooking, getStats, cancelBooking, assignDriverToBooking,
  startRide, completeRide, releaseRide, getPendingBookings, getBookingsByDriver };
