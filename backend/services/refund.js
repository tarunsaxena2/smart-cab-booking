const db = require("../config/db");

async function refund(bookingId) {
  const { rows: [p] } = await db.query("SELECT * FROM payments WHERE booking_id=$1 ORDER BY id DESC LIMIT 1", [bookingId]);
  if (!p) return null;
  let status = "Failed"; // paisa liya hi nahi gaya
  if (p.payment_status === "Success" && p.payment_method === "razorpay") {
    status = "RefundPending";
    try {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
      const r = await fetch(`${process.env.RAZORPAY_API || "https://api.razorpay.com"}/v1/payments/${p.gateway_payment_id}/refund`,
        { method: "POST", headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(10000) });
      if (r.ok) status = "Refunded";
    } catch (e) { console.error("Refund:", e.message); }
  }
  await db.query("UPDATE payments SET payment_status=$2 WHERE id=$1", [p.id, status]);
  return status;
}
module.exports = { refund };
