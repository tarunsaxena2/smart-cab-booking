const express = require("express");
const crypto = require("crypto");
const { body, param } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
const customer = [auth, role("customer")];
const q = async (sql, p) => (await db.query(sql, p)).rows;
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const bookingRule = [body("bookingId").isInt({ min: 1 }).withMessage("Invalid booking id"), validate];

// apni, bina cancel wali, bina paid booking; amount database se
async function payable(req, res) {
  const [booking] = await q("SELECT id, estimated_fare FROM bookings WHERE id=$1 AND user_id=$2 AND booking_status<>'Cancelled'", [req.body.bookingId, req.user.id]);
  if (!booking) return void fail(res, 404, "Booking not found");
  const [payment] = await q("SELECT * FROM payments WHERE booking_id=$1 ORDER BY id DESC LIMIT 1", [booking.id]);
  if (payment?.payment_status === "Success") return void fail(res, 400, "Payment pehle hi ho chuka hai");
  return { booking, payment };
}

const save = (found, method, txn) => found.payment
  ? q("UPDATE payments SET payment_method=$2, transaction_id=$3, payment_status='Pending', paid_at=NULL WHERE id=$1", [found.payment.id, method, txn])
  : q("INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id) VALUES ($1,$2,$3,'Pending',$4)", [found.booking.id, found.booking.estimated_fare, method, txn]);

router.post("/cash", customer, bookingRule, async (req, res) => {
  const found = await payable(req, res);
  if (!found) return;
  await save(found, "cash", `CASH-${found.booking.id}`);
  res.json({ success: true, message: "Cash chuna gaya, ride ke baad driver ko do" });
});

router.post("/order", customer, bookingRule, async (req, res) => {
  const key = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key?.startsWith("rzp_test_") || !secret) return fail(res, 503, "Razorpay test keys .env me set nahi hain");
  const found = await payable(req, res);
  if (!found) return;
  const amount = Math.round(Number(found.booking.estimated_fare) * 100);
  let orderId = found.payment?.payment_method === "razorpay" ? found.payment.transaction_id : null;
  if (!orderId) {
    const r = await fetch(`${process.env.RAZORPAY_API || "https://api.razorpay.com"}/v1/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${key}:${secret}`).toString("base64") },
      body: JSON.stringify({ amount, currency: "INR", receipt: `booking_${found.booking.id}` }),
    });
    const order = await r.json();
    if (!r.ok) return fail(res, 502, "Razorpay order nahi ban paya, keys check karo");
    orderId = order.id;
    await save(found, "razorpay", orderId);
  }
  res.json({ success: true, key, orderId, amount });
});

// signature sahi ho tabhi paid
router.post("/verify", customer, body(["orderId", "paymentId", "signature"]).isString().notEmpty(), validate, async (req, res) => {
  const { orderId, paymentId, signature } = req.body;
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "").update(`${orderId}|${paymentId}`).digest("hex");
  const good = process.env.RAZORPAY_KEY_SECRET && signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!good) return fail(res, 400, "Payment verify nahi hua");
  const rows = await q(
    `UPDATE payments p SET payment_status='Success', paid_at=CURRENT_TIMESTAMP, gateway_payment_id=$3 FROM bookings b
     WHERE b.id=p.booking_id AND b.user_id=$1 AND p.transaction_id=$2 RETURNING p.booking_id, b.booking_status`, [req.user.id, orderId, paymentId]);
  if (!rows[0]) return fail(res, 404, "Payment record nahi mila");
  if (rows[0].booking_status === "Cancelled") await require("../services/refund").refund(rows[0].booking_id);
  res.json({ success: true, message: "Payment verify ho gaya", bookingId: rows[0].booking_id });
});

// har role ko sirf apne hisse ke payments
router.get("/", auth, async (req, res) => {
  const where = { admin: "$1::int IS NOT NULL", customer: "b.user_id=$1", driver: "d.user_id=$1" }[req.user.role];
  if (!where) return fail(res, 403, "Allowed nahi");
  const from = `FROM payments p JOIN bookings b ON b.id=p.booking_id LEFT JOIN users u ON u.id=b.user_id
    LEFT JOIN drivers d ON d.id=b.driver_id LEFT JOIN users du ON du.id=d.user_id WHERE ${where}`;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const status = String(req.query.status || "");
  const filter = `${from} AND ($2='' OR p.payment_status::text=$2)`;
  const payments = await q(`SELECT p.id, p.booking_id, p.amount, p.payment_method, p.payment_status, b.pickup_location, b.drop_location,
    u.name AS customer, du.name AS driver ${filter} ORDER BY p.id DESC LIMIT 10 OFFSET $3`, [req.user.id, status, (page - 1) * 10]);
  const [{ count }] = await q(`SELECT COUNT(*)::int AS count ${filter}`, [req.user.id, status]);
  const [totals] = await q(`SELECT
    COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status::text='Success'),0)::float AS paid,
    COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status::text='Pending'),0)::float AS pending,
    COALESCE(SUM(p.amount) FILTER (WHERE p.payment_status::text='Refunded'),0)::float AS refunded ${from}`, [req.user.id]);
  res.json({ success: true, payments, totals, page, pages: Math.max(1, Math.ceil(count / 10)) });
});

router.get("/:bookingId", auth, param("bookingId").isInt(), validate, async (req, res) => {
  const [b] = await q("SELECT user_id FROM bookings WHERE id=$1", [req.params.bookingId]);
  if (!b || (req.user.role !== "admin" && b.user_id !== req.user.id)) return fail(res, 404, "Booking not found");
  res.json({ success: true, payments: await q("SELECT * FROM payments WHERE booking_id=$1 ORDER BY id DESC", [req.params.bookingId]) });
});

module.exports = router;
