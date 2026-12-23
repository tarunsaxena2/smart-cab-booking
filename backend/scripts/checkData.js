// Database me ulte-seedhe records dhoondhta hai: node scripts/checkData.js
require("dotenv").config();
const db = require("../config/db");
const checks = {
  "Driver ke bina chalu ride": "SELECT id FROM bookings WHERE booking_status IN ('Accepted','Ongoing') AND driver_id IS NULL",
  "Customer ki ek se zyada active ride": "SELECT user_id AS id FROM bookings WHERE booking_status IN ('Pending','Accepted','Ongoing') GROUP BY user_id HAVING COUNT(*)>1",
  "Driver ki ek se zyada active ride": "SELECT driver_id AS id FROM bookings WHERE booking_status IN ('Accepted','Ongoing') GROUP BY driver_id HAVING COUNT(*)>1",
};
(async () => {
  for (const [name, sql] of Object.entries(checks)) {
    const { rows } = await db.query(sql);
    console.log(name, "->", rows.length ? rows.map((r) => r.id).join(", ") : "OK");
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
