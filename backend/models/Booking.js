const db = require("../config/db");
const { randomInt } = require("crypto");
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const ACTIVE = "('Pending','Accepted','Ongoing')";
const WITH_DRIVER = `SELECT b.*, u.name AS driver_name, u.phone AS driver_phone, d.current_latitude AS driver_lat, d.current_longitude AS driver_lng,
  (SELECT vehicle_number FROM vehicles v WHERE v.driver_id=d.id ORDER BY v.id DESC LIMIT 1) AS vehicle_number,
  EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id=b.id) AS reviewed
  FROM bookings b LEFT JOIN drivers d ON d.id=b.driver_id LEFT JOIN users u ON u.id=d.user_id`;

// ek customer ki ek hi active ride: lock ke andar check + insert
const createBooking = async (userId, b) => {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [userId]);
    const busy = await client.query(`SELECT 1 FROM bookings WHERE user_id=$1 AND booking_status IN ${ACTIVE}`, [userId]);
    let row = null;
    if (!busy.rows.length) {
      row = (await client.query(
        `INSERT INTO bookings (user_id,pickup_location,drop_location,pickup_latitude,pickup_longitude,drop_latitude,drop_longitude,cab_type,distance_km,estimated_fare)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [userId, b.pickupLocation, b.dropLocation, b.pickup.lat, b.pickup.lng, b.drop.lat, b.drop.lng, b.cabType, b.distanceKm, b.fare]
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
  const [active] = await q(`${WITH_DRIVER} WHERE b.user_id=$1 AND b.booking_status IN ${ACTIVE} ORDER BY b.id DESC LIMIT 1`, [userId]);
  return { ...s, active: active || null };
};
const cancelBooking = async (id, userId) =>
  (await q("UPDATE bookings SET booking_status='Cancelled' WHERE id=$1 AND user_id=$2 AND booking_status IN ('Pending','Accepted') RETURNING *", [id, userId]))[0];
// ek driver ki ek hi active ride
const assignDriverToBooking = async (id, driverId) =>
  (await q(`UPDATE bookings SET driver_id=$1, booking_status='Accepted', start_otp=$3 WHERE id=$2 AND booking_status='Pending'
    AND NOT EXISTS (SELECT 1 FROM bookings WHERE driver_id=$1 AND booking_status IN ('Accepted','Ongoing')) RETURNING *`,
    [driverId, id, String(randomInt(1000, 10000))]))[0];
const startRide = async (id, driverId, otp) =>
  (await q("UPDATE bookings SET booking_status='Ongoing', ride_start_time=CURRENT_TIMESTAMP WHERE id=$1 AND driver_id=$2 AND booking_status='Accepted' AND start_otp=$3 RETURNING *", [id, driverId, otp]))[0];
const completeRide = async (id, driverId) =>
  (await q("UPDATE bookings SET booking_status='Completed', ride_end_time=CURRENT_TIMESTAMP WHERE id=$1 AND driver_id=$2 AND booking_status='Ongoing' RETURNING *", [id, driverId]))[0];
const getPendingBookings = () => q("SELECT * FROM bookings WHERE booking_status='Pending' ORDER BY booking_time DESC");
const getBookingsByDriver = (driverId) => q("SELECT * FROM bookings WHERE driver_id=$1 ORDER BY booking_time DESC", [driverId]);
module.exports = { createBooking, getBookingsByUser, countByUser, getBooking, getStats, cancelBooking, assignDriverToBooking,
  startRide, completeRide, getPendingBookings, getBookingsByDriver };
