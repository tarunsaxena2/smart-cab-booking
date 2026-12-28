// Razorpay seedha batata hai, chahe customer ka browser band ho gaya ho
const crypto = require("crypto");
const db = require("../config/db");
const { refund } = require("../services/refund");

module.exports = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sent = String(req.get("x-razorpay-signature") || "");
  if (!secret || !Buffer.isBuffer(req.body)) return res.status(503).json({ success: false, message: "Webhook set nahi hai" });
  const expected = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
  if (sent.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected))) {
    return res.status(400).json({ success: false, message: "Signature galat" });
  }
  const event = JSON.parse(req.body.toString("utf8"));
  const pay = event.payload?.payment?.entity;
  if (event.event === "payment.captured" && pay?.order_id) {
    const { rows } = await db.query(
      `UPDATE payments p SET payment_status='Success', paid_at=CURRENT_TIMESTAMP, gateway_payment_id=$2 FROM bookings b
       WHERE b.id=p.booking_id AND p.transaction_id=$1 AND p.payment_status::text IN ('Pending','Failed')
       RETURNING p.booking_id, b.booking_status`, [pay.order_id, pay.id]);
    if (rows[0]?.booking_status === "Cancelled") await refund(rows[0].booking_id);
  }
  res.json({ success: true });
};
