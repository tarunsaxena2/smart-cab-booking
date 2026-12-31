const db = require("../config/db");
const q = async (text, params = []) => (await db.query(text, params)).rows;
const SIZE = 10;

const getAdminDashboard = async (req, res) => {
  const [d] = await q(`SELECT
    (SELECT COUNT(*) FROM users WHERE role='customer')::int AS "totalUsers",
    (SELECT COUNT(*) FROM users WHERE role='driver')::int AS "totalDrivers",
    (SELECT COUNT(*) FROM bookings)::int AS "totalBookings",
    (SELECT COUNT(*) FROM bookings WHERE lower(status::text)='completed')::int AS "completedRides",
    (SELECT COUNT(*) FROM bookings WHERE lower(status::text)='pending')::int AS "pendingRides",
    (SELECT COALESCE(SUM(amount),0) FROM payments WHERE lower(status::text) IN ('success','paid','completed'))::float AS "totalRevenue"`);

  const chart = await q(`SELECT to_char(day,'DD Mon') AS day,
    (SELECT COUNT(*) FROM bookings WHERE created_at::date=day)::int AS rides,
    (SELECT COALESCE(SUM(amount),0) FROM payments WHERE lower(status::text) IN ('success','paid','completed') AND created_at::date=day)::float AS revenue
    FROM (SELECT CURRENT_DATE - g AS day FROM generate_series(6,0,-1) g) days
    ORDER BY days.day`);

  res.json({ success: true, dashboard: d, chart });
};

const LISTS = {
  users: {
    sql: "SELECT id, name, email, phone, role, created_at FROM users",
    find: "coalesce(name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(role::text,'')",
  },
  drivers: {
    sql: `SELECT d.id, d.user_id, d.license_number, d.is_available, d.rating,
                 d.current_latitude, d.current_longitude, u.name, u.email, u.phone
          FROM drivers d
          JOIN users u ON u.id = d.user_id`,
    find: "coalesce(name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(license_number,'')",
  },
  bookings: {
    sql: `SELECT b.id, b.pickup_location, b.dropoff_location, b.fare, b.status::text AS status, b.created_at,
                 u.name AS customer_name, du.name AS driver_name
          FROM bookings b
          LEFT JOIN users u ON u.id = b.customer_id
          LEFT JOIN drivers d ON d.id = b.driver_id
          LEFT JOIN users du ON du.id = d.user_id`,
    find: "coalesce(customer_name,'') || ' ' || coalesce(driver_name,'') || ' ' || coalesce(pickup_location,'') || ' ' || coalesce(dropoff_location,'') || ' ' || coalesce(status::text,'')",
  },
  payments: {
    sql: `SELECT p.id, p.booking_id, p.amount, p.payment_method, p.status::text AS status, p.transaction_id, p.created_at,
                 u.name AS customer_name
          FROM payments p
          LEFT JOIN bookings b ON b.id = p.booking_id
          LEFT JOIN users u ON u.id = b.customer_id`,
    find: "coalesce(customer_name,'') || ' ' || coalesce(transaction_id,'') || ' ' || coalesce(status::text,'')",
  },
  reviews: {
    sql: `SELECT r.id, r.booking_id, r.rating, r.comment, r.created_at,
                 u.name AS reviewer_name
          FROM reviews r
          LEFT JOIN users u ON u.id = r.reviewer_id`,
    find: "coalesce(reviewer_name,'') || ' ' || coalesce(comment,'')",
  },
};

const list = (name) => async (req, res) => {
  const { sql, find } = LISTS[name];
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const search = String(req.query.search || "").trim().toLowerCase();
  const rows = await q(
    `SELECT *
     FROM (
       SELECT t.*, COUNT(*) OVER()::int AS full_count
       FROM (${sql}) t
       WHERE ($1 = '' OR strpos(lower(${find}), $1) > 0)
     ) sub
     ORDER BY id DESC
     LIMIT ${SIZE} OFFSET $2`,
    [search, (page - 1) * SIZE]
  );
  res.json({
    success: true,
    [name]: rows,
    page,
    pages: Math.max(1, Math.ceil((rows[0]?.full_count || 0) / SIZE)),
  });
};

const setBlocked = async (req, res) => {
  const id = Number(req.params.userId);
  if (!Number.isInteger(id) || id === req.user.id) {
    return res.status(400).json({ success: false, message: "Ye account block nahi kar sakte" });
  }
  const blocked = req.body?.blocked === true;
  const [user] = await q(
    "SELECT id FROM users WHERE id=$1 AND role <> 'admin'",
    [id]
  );
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  if (blocked) {
    await q("UPDATE drivers SET is_available=FALSE WHERE user_id=$1", [id]);
  }
  res.json({
    success: true,
    message: blocked ? "User block ho gaya" : "User unblock ho gaya",
  });
};

module.exports = { getAdminDashboard, list, setBlocked };
