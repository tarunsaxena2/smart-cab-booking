const db = require("../config/db");

async function askRazorpay(paymentId) {
  try {
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const r = await fetch(`${process.env.RAZORPAY_API || "https://api.razorpay.com"}/v1/payments/${paymentId}/refund`,
      { method: "POST", headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(10000) });
    return r.ok;
  } catch (e) {
    console.error("Refund:", e.message);
    return false;
  }
}

// booking ka har paid payment refund karo, sirf aakhri wala nahi
async function refund(bookingId) {
  const { rows } = await db.query("SELECT * FROM payments WHERE booking_id=$1 ORDER BY id", [bookingId]);
  let result = null;
  for (const p of rows) {
    const state = String(p.payment_status);
    if (state === "Refunded") continue;
    let status = "Failed"; // paisa aaya hi nahi
    if (p.payment_method === "razorpay" && (state === "Success" || state === "RefundPending")) {
      status = (await askRazorpay(p.gateway_payment_id)) ? "Refunded" : "RefundPending";
    }
    await db.query("UPDATE payments SET payment_status=$2 WHERE id=$1", [p.id, status]);
    if (result !== "RefundPending" && !(result === "Refunded" && status === "Failed")) result = status;
  }
  return result;
}

// jo refund fail hue the unhe dobara try karo
async function retryRefunds() {
  const { rows } = await db.query("SELECT DISTINCT booking_id FROM payments WHERE payment_status::text='RefundPending'");
  for (const r of rows) await refund(r.booking_id);
}

module.exports = { refund, retryRefunds };
