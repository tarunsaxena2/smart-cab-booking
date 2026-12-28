const db = require("../config/db");
const { RATES, fareFor } = require("./fare");

// zyada requests aur kam drivers to fare badhta hai
async function surgeNow() {
  const { rows: [r] } = await db.query(`SELECT
    (SELECT COUNT(*) FROM bookings WHERE booking_status='Pending' AND scheduled_at IS NULL AND booking_time > LOCALTIMESTAMP - interval '15 minutes')::float AS waiting,
    (SELECT COUNT(*) FROM drivers WHERE availability=TRUE AND verified=TRUE)::float AS online`);
  const ratio = r.waiting / Math.max(1, r.online);
  return ratio > 2 ? 1.5 : ratio > 1 ? 1.25 : 1;
}

async function quote(userId, km, code, scheduled) {
  const surge = scheduled ? 1 : await surgeNow();
  let promo = null;
  if (code) {
    const { rows } = await db.query(
      `SELECT * FROM promos WHERE code=$1 AND active=TRUE AND NOT EXISTS
       (SELECT 1 FROM bookings WHERE user_id=$2 AND promo_code=$1 AND booking_status<>'Cancelled')`, [code.toUpperCase().trim(), userId]);
    if (!rows[0]) {
      const error = new Error("Promo code galat hai ya use ho chuka hai");
      error.status = 400; error.expose = true;
      throw error;
    }
    promo = rows[0];
  }
  const fares = {}, discounts = {};
  for (const type of Object.keys(RATES)) {
    const full = Math.round(fareFor(type, km) * surge);
    discounts[type] = promo ? Math.min(promo.max_discount, Math.round((full * promo.percent) / 100)) : 0;
    fares[type] = full - discounts[type];
  }
  return { surge, fares, discounts, promo: promo?.code || null };
}
module.exports = { quote };
