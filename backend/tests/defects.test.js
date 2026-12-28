// Defect report ke tests. Alag khaali TEST database chahiye: TEST_DB_NAME=cab_test npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config();

const DB = process.env.TEST_DB_NAME;
if (!DB || !/test/i.test(DB)) {
  console.error("TEST_DB_NAME set karo (naam me 'test' ho). Is database ka data mit jayega.");
  process.exit(1);
}
// test ke andar ka har code bhi sirf TEST database use kare, .env wala asli nahi
process.env.DB_NAME = DB;
process.env.DATABASE_URL = "";
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: DB, options: "-c TimeZone=Asia/Kolkata" });
const PORT = 5077, BASE = `http://localhost:${PORT}/api`;
let server;

const api = async (method, url, token, body, headers = {}) => {
  const res = await fetch(BASE + url, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...headers }, body: body && (typeof body === "string" ? body : JSON.stringify(body)) });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const login = async (email) => (await api("POST", "/auth/login", null, { email, password: "secret1" })).token;
const user = async (email, role) => (await pool.query("INSERT INTO users (name,email,password,role) VALUES ('T',$1,$2,$3) RETURNING id", [email, await bcrypt.hash("secret1", 10), role])).rows[0].id;
async function driver(email, type = "Mini") {
  const uid = await user(email, "driver");
  const { rows: [d] } = await pool.query("INSERT INTO drivers (user_id,license_number,experience,verified,availability,current_latitude,current_longitude) VALUES ($1,$2,1,TRUE,TRUE,27,78) RETURNING id", [uid, email]);
  if (type) await pool.query("INSERT INTO vehicles (driver_id,vehicle_type,vehicle_name,vehicle_model,vehicle_number,approved) VALUES ($1,$2,'x','x',$3,TRUE)", [d.id, type, `V${d.id}XYZ`]);
  return { uid, id: d.id, token: await login(email) };
}
const ride = async (uid, type = "Mini") => (await pool.query("INSERT INTO bookings (user_id,pickup_location,drop_location,pickup_latitude,pickup_longitude,cab_type,distance_km,estimated_fare) VALUES ($1,'a','b',27,78,$2,5,100) RETURNING id", [uid, type])).rows[0].id;
const status = async (id) => (await pool.query("SELECT booking_status::text AS s FROM bookings WHERE id=$1", [id])).rows[0].s;

before(async () => {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await pool.query(fs.readFileSync(path.join(__dirname, "../database/schema.sql"), "utf8"));
  server = spawn("node", ["server.js"], { cwd: path.join(__dirname, ".."), env: { ...process.env, DB_NAME: DB, PORT, TRUST_PROXY: "", SIGNUP_LIMIT: "3", JWT_SECRET: "test", RAZORPAY_WEBHOOK_SECRET: "hook" }, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try { await fetch(BASE); return; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  throw new Error("Server start nahi hua");
});
after(async () => { server?.kill(); await pool.end(); await require("../config/db").end(); });

test("2: ek driver ko ek saath do ride nahi", async () => {
  const d = await driver("race@t.com");
  for (let i = 0; i < 5; i++) {
    const a = await ride(await user(`ra${i}@t.com`, "customer")), b = await ride(await user(`rb${i}@t.com`, "customer"));
    const res = await Promise.all([a, b].map((id) => api("PUT", `/bookings/${id}/accept`, d.token)));
    assert.equal(res.filter((r) => r.status === 200).length, 1);
    await pool.query("UPDATE bookings SET booking_status='Cancelled' WHERE id IN ($1,$2)", [a, b]);
  }
});

test("4,5,6: vehicle zaroori, type match, driver ride chhod sakta hai", async () => {
  const none = await driver("nocar@t.com", null), suv = await driver("suv@t.com", "SUV"), mini = await driver("mini@t.com");
  const id = await ride(await user("c1@t.com", "customer"));
  assert.notEqual((await api("PUT", `/bookings/${id}/accept`, none.token)).status, 200);
  assert.notEqual((await api("PUT", `/bookings/${id}/accept`, suv.token)).status, 200);
  assert.equal((await api("PUT", `/bookings/${id}/accept`, mini.token)).status, 200);
  assert.equal((await api("PUT", `/bookings/${id}/release`, mini.token, { reason: "car kharab" })).status, 200);
  assert.equal(await status(id), "Pending");
});

test("3: driver block hone par Ongoing ride atakti nahi", async () => {
  await user("adm@t.com", "admin");
  const d = await driver("blk@t.com"), id = await ride(await user("c2@t.com", "customer"));
  await pool.query("UPDATE bookings SET booking_status='Ongoing', driver_id=$2 WHERE id=$1", [id, d.id]);
  assert.equal((await api("PUT", `/admin/users/${d.uid}/block`, await login("adm@t.com"), { blocked: true })).status, 200);
  assert.equal(await status(id), "Cancelled");
});

test("8: webhook payment ko Success karta hai, galat signature nahi", async () => {
  const id = await ride(await user("c3@t.com", "customer"));
  await pool.query("INSERT INTO payments (booking_id,amount,payment_method,transaction_id) VALUES ($1,100,'razorpay','order_w')", [id]);
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_w", order_id: "order_w" } } } });
  const sig = crypto.createHmac("sha256", "hook").update(body).digest("hex");
  assert.equal((await api("POST", "/payments/webhook", null, body, { "x-razorpay-signature": "bad" })).status, 400);
  assert.equal((await api("POST", "/payments/webhook", null, body, { "x-razorpay-signature": sig })).status, 200);
  assert.equal((await pool.query("SELECT payment_status::text AS s FROM payments WHERE booking_id=$1", [id])).rows[0].s, "Success");
});

test("11,22: password badalne par purana token band; email case farak nahi", async () => {
  await user("pw@t.com", "customer");
  const old = await login("PW@T.com");
  assert.ok(old);
  const res = await api("PUT", "/auth/password", old, { currentPassword: "secret1", newPassword: "secret2" });
  assert.equal((await api("GET", "/auth/profile", old)).status, 401);
  assert.equal((await api("GET", "/auth/profile", res.token)).status, 200);
});

test("13: aage ki scheduled ride abhi ki booking nahi rokti", async () => {
  const uid = await user("sch@t.com", "customer");
  await pool.query("INSERT INTO bookings (user_id,pickup_location,drop_location,cab_type,distance_km,estimated_fare,scheduled_at) VALUES ($1,'a','b','Mini',5,100, now() + interval '3 days')", [uid]);
  const { createBooking } = require("../models/Booking");
  const made = await createBooking(uid, { pickupLocation: "a", dropLocation: "b", pickup: { lat: 27, lng: 78 }, drop: { lat: 27.1, lng: 78 }, cabType: "Mini", distanceKm: 5, fare: 100, discount: 0, surge: 1 });
  assert.ok(made);
});

test("16,21,28,29,30,32: access aur input checks", async () => {
  const d = await driver("rev@t.com"), c = (await user("c4@t.com", "customer"), await login("c4@t.com"));
  assert.equal((await api("GET", `/reviews/driver/${d.id}`)).status, 401);
  assert.equal((await api("POST", "/reviews", c, { bookingId: 1.5, driverId: 1, rating: 5 })).status, 400);
  const signup = (extra) => api("POST", "/auth/register", null, { name: "n", email: `${Math.random()}@t.com`, phone: "9999999999", password: "secret1", ...extra });
  assert.equal((await signup({ phone: "abc" })).status, 400);
  assert.equal((await signup({ name: "x".repeat(200) })).status, 400);
  const car = { vehicleType: "Mini", vehicleName: "x", vehicleNumber: "UP 80-1234" };
  assert.equal((await api("POST", "/vehicles", d.token, car)).status, 201);
  assert.equal((await api("POST", "/vehicles", d.token, { ...car, vehicleNumber: "up801234" })).status, 409);
  assert.equal((await api("POST", "/payments/cash", c, { bookingId: 1 })).status, 404);
});

test("security: signup limit", async () => {
  let last;
  for (let i = 0; i < 5; i++) last = await api("POST", "/auth/register", null, { name: "n", email: `bot${i}@t.com`, phone: "9999999999", password: "secret1" });
  assert.equal(last.status, 429);
});

test("security: SOS ek hi baar, share token driver ko nahi, bina approval gaadi nahi", async () => {
  const d = await driver("sec@t.com"), uid = await user("sec-c@t.com", "customer"), c = await login("sec-c@t.com"), id = await ride(uid);
  await pool.query("UPDATE vehicles SET approved=FALSE WHERE driver_id=$1", [d.id]);
  assert.notEqual((await api("PUT", `/bookings/${id}/accept`, d.token)).status, 200);
  await pool.query("UPDATE vehicles SET approved=TRUE WHERE driver_id=$1", [d.id]);
  assert.equal((await api("PUT", `/bookings/${id}/accept`, d.token)).status, 200);
  await api("POST", `/rides/${id}/sos`, c); await api("POST", `/rides/${id}/sos`, c);
  assert.equal((await pool.query("SELECT COUNT(*)::int AS n FROM sos_alerts WHERE booking_id=$1", [id])).rows[0].n, 1);
  await api("POST", `/rides/${id}/share`, c);
  await api("PUT", `/bookings/${id}/release`, d.token, { reason: "test" });
  const seen = (await api("GET", "/bookings/requests", d.token)).rideRequests.find((r) => r.id === id);
  assert.ok(seen && !("share_token" in seen));
});


test("rejected gaadi dobara bheji ja sakti hai; late scheduled ride release par cancel nahi", async () => {
  const d = await driver("again@t.com", null), car = { vehicleType: "Mini", vehicleName: "x", vehicleNumber: "UP80ZZ9999" };
  const made = await api("POST", "/vehicles", d.token, car);
  await pool.query("UPDATE vehicles SET approved=FALSE, is_active=FALSE WHERE id=$1", [made.vehicle.id]);
  assert.equal((await api("POST", "/vehicles", d.token, car)).status, 201);
  const id = await ride(await user("late@t.com", "customer"));
  await pool.query("UPDATE bookings SET scheduled_at = now() - interval '1 hour' WHERE id=$1", [id]);
  await require("../services/rides").expirePending();
  assert.equal(await status(id), "Pending");
});

test("unpaid completed ride ho to nayi booking nahi", async () => {
  const uid = await user("due@t.com", "customer"), id = await ride(uid);
  await pool.query("UPDATE bookings SET booking_status='Completed' WHERE id=$1", [id]);
  process.env.RAZORPAY_KEY_ID = "rzp_test_x";
  process.env.RAZORPAY_KEY_SECRET = "x";
  const { createBooking } = require("../models/Booking");
  const next = () => createBooking(uid, { pickupLocation: "a", dropLocation: "b", pickup: { lat: 27, lng: 78 }, drop: { lat: 27.1, lng: 78 }, cabType: "Mini", distanceKm: 5, fare: 100, discount: 0, surge: 1 });
  await assert.rejects(next, /payment karo/);
  await pool.query("INSERT INTO payments (booking_id,amount,payment_method,payment_status) VALUES ($1,100,'razorpay','Success')", [id]);
  assert.ok(await next());
});

test("10: nakli X-Forwarded-For se login limit nahi tootti", async () => {
  let last;
  for (let i = 0; i < 12; i++) last = await api("POST", "/auth/login", null, { email: "no@t.com", password: "bad" }, { "x-forwarded-for": `1.2.3.${i}` });
  assert.equal(last.status, 429);
});
