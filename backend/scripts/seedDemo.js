// Demo data: node scripts/seedDemo.js <password>
require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const q = async (s, p) => (await db.query(s, p)).rows;
(async () => {
  const password = process.argv[2];
  if (!password || password.length < 6) throw new Error("Use: node scripts/seedDemo.js <password 6+>");
  if ((await q("SELECT 1 FROM users WHERE email='demo.customer@test.com'")).length) return console.log("Demo data pehle se hai");
  const hash = await bcrypt.hash(password, 10);
  const add = async (name, email, role) => (await q("INSERT INTO users (name,email,phone,password,role) VALUES ($1,$2,'9999999999',$3,$4) RETURNING id", [name, email, hash, role]))[0].id;
  const c = await add("Demo Customer", "demo.customer@test.com", "customer");
  const u = await add("Demo Driver", "demo.driver@test.com", "driver");
  const [d] = await q("INSERT INTO drivers (user_id,license_number,experience,rating,verified) VALUES ($1,'DEMO-LIC-1',4,5,TRUE) RETURNING id", [u]);
  await q("INSERT INTO vehicles (driver_id,vehicle_type,vehicle_name,vehicle_model,vehicle_number,approved) VALUES ($1,'Sedan','Dzire','Dzire','DEMO1234',TRUE)", [d.id]);
  for (const [from, to, km, fare] of [["Agra", "Mathura", 58, 890], ["Agra", "Aligarh", 85, 1295]]) {
    const [b] = await q("INSERT INTO bookings (user_id,driver_id,pickup_location,drop_location,cab_type,distance_km,estimated_fare,booking_status,ride_end_time) VALUES ($1,$2,$3,$4,'Sedan',$5,$6,'Completed',CURRENT_TIMESTAMP) RETURNING id", [c, d.id, from, to, km, fare]);
    await q("INSERT INTO payments (booking_id,amount,payment_method,payment_status,transaction_id,paid_at) VALUES ($1,$2,'razorpay','Success',$3,CURRENT_TIMESTAMP)", [b.id, fare, "DEMO-" + b.id]);
  }
  console.log("Demo data ready: demo.customer@test.com, demo.driver@test.com");
})().then(() => process.exit(0)).catch((e) => { console.error(e.message); process.exit(1); });
