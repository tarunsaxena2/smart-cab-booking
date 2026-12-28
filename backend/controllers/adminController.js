const db = require("../config/db");
const { kick } = require("../realtime");
const { releaseBlocked } = require("../services/rides");

const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const SIZE = 10;

const getAdminDashboard = async (req, res) => {
  const [d] = await q(`SELECT
    (SELECT COUNT(*) FROM users WHERE role='customer')::int AS "totalUsers",
    (SELECT COUNT(*) FROM users WHERE role='driver')::int AS "totalDrivers",
    (SELECT COUNT(*) FROM bookings)::int AS "totalBookings",
    (SELECT COUNT(*) FROM bookings WHERE booking_status='Completed')::int AS "completedRides",
    (SELECT COUNT(*) FROM bookings WHERE booking_status='Pending')::int AS "pendingRides",
    (SELECT COALESCE(SUM(amount),0) FROM payments WHERE payment_status='Success')::float AS "totalRevenue"`);
  const chart = await q(`SELECT to_char(day,'DD Mon') AS day,
    (SELECT COUNT(*) FROM bookings WHERE booking_time::date=day)::int AS rides,
    (SELECT COALESCE(SUM(amount),0) FROM payments WHERE payment_status='Success' AND paid_at::date=day)::float AS revenue
    FROM (SELECT CURRENT_DATE - g AS day FROM generate_series(6,0,-1) g) days ORDER BY days.day`);
  res.json({ success: true, dashboard: d, chart });
};

const LISTS = {
  users: { sql: "SELECT id,name,email,phone,role,is_active,created_at FROM users", find: "name || ' ' || email" },
  drivers: { sql: `SELECT d.id,d.user_id,d.license_number,d.experience,d.availability,d.rating,u.name,u.email,u.phone,u.is_active
    FROM drivers d JOIN users u ON u.id=d.user_id`, find: "name || ' ' || email || ' ' || license_number" },
  bookings: { sql: `SELECT b.id,b.pickup_location,b.drop_location,b.estimated_fare,b.booking_status,b.booking_time,u.name AS customer_name,du.name AS driver_name
    FROM bookings b LEFT JOIN users u ON u.id=b.user_id LEFT JOIN drivers d ON d.id=b.driver_id LEFT JOIN users du ON du.id=d.user_id`,
    find: "coalesce(customer_name,'') || ' ' || coalesce(driver_name,'') || ' ' || pickup_location || ' ' || drop_location || ' ' || booking_status" },
  payments: { sql: `SELECT p.*,u.name AS customer_name FROM payments p LEFT JOIN bookings b ON b.id=p.booking_id LEFT JOIN users u ON u.id=b.user_id`,
    find: "coalesce(customer_name,'') || ' ' || coalesce(transaction_id,'') || ' ' || payment_status" },
};

LISTS.reviews = { sql: `SELECT r.id,r.rating,r.comment,u.name AS customer_name,du.name AS driver_name FROM reviews r
  LEFT JOIN users u ON u.id=r.user_id LEFT JOIN drivers d ON d.id=r.driver_id LEFT JOIN users du ON du.id=d.user_id`,
  find: "coalesce(customer_name,'') || ' ' || coalesce(driver_name,'') || ' ' || coalesce(comment,'')" };

const list = (name) => async (req, res) => {
  const { sql, find } = LISTS[name];
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const rows = await q(`SELECT *, COUNT(*) OVER()::int AS full_count FROM (${sql}) t WHERE strpos(lower(${find}), lower($1)) > 0
    ORDER BY id DESC LIMIT ${SIZE} OFFSET $2`, [String(req.query.search || ""), (page - 1) * SIZE]);
  res.json({ success: true, [name]: rows, page, pages: Math.max(1, Math.ceil((rows[0]?.full_count || 0) / SIZE)) });
};

// delete ki jagah block/unblock, history bachi rehti hai
const setBlocked = async (req, res) => {
  const id = Number(req.params.userId);
  if (!Number.isInteger(id) || id === req.user.id) {
    return res.status(400).json({ success: false, message: "Ye account block nahi kar sakte" });
  }
  const blocked = req.body?.blocked === true;
  const [user] = await q("UPDATE users SET is_active=$1 WHERE id=$2 AND role <> 'admin' RETURNING id", [!blocked, id]);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  if (blocked) {
    await q("UPDATE drivers SET availability=FALSE WHERE user_id=$1", [id]);
    await releaseBlocked(id);
    kick(id);
  }
  res.json({ success: true, message: blocked ? "User block ho gaya" : "User unblock ho gaya" });
};

module.exports = { getAdminDashboard, list, setBlocked };
