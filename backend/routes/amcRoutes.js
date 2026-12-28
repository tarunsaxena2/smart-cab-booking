const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const rateLimit = require("express-rate-limit");
const { body, param } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const ok = (res, data = {}) => res.json({ success: true, ...data });
const id = [param("id").isInt({ min: 1 }), validate];
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const notify = (userId, title, message) => q("INSERT INTO notifications (user_id, title, message) VALUES ($1,$2,$3)", [userId, title, message]);

// ---------- forgot password ----------
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { success: false, message: "Bahut requests, thodi der baad try karo" } });

async function sendReset(email, link) {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const mail = nodemailer.createTransport({ host: process.env.SMTP_HOST || "smtp.gmail.com", port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    return mail.sendMail({ from: process.env.SMTP_USER, to: email, subject: "Smart Cab password reset", text: `Ye link 15 minute tak chalega:\n${link}` });
  }
  // local testing ke liye; production me link kabhi log nahi hota
  if (process.env.NODE_ENV !== "production") console.log("Password reset link:", link);
}

router.post("/password/forgot", limit, body("email").isEmail().withMessage("Sahi email likho"), validate, async (req, res) => {
  const [user] = await q("SELECT id, email FROM users WHERE lower(email)=lower($1) AND role<>'admin' LIMIT 1", [String(req.body.email).trim()]);
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await q(`INSERT INTO password_resets VALUES ($1,$2, now() + interval '15 minutes')
      ON CONFLICT (user_id) DO UPDATE SET token_hash=$2, expires_at=now() + interval '15 minutes'`, [user.id, sha(token)]);
    sendReset(user.email, `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`).catch((e) => console.error("Mail:", e.message));
  }
  ok(res, { message: "Customer ya driver email registered hai to link bhej diya gaya hai. Admin ka password doosra admin Accounts page se badalta hai." });
});

router.post("/password/reset", limit, body("token").isLength({ min: 64, max: 64 }).withMessage("Link galat hai"), body("password").isLength({ min: 6 }).withMessage("Password 6+ characters"), validate, async (req, res) => {
  const [row] = await q("DELETE FROM password_resets WHERE token_hash=$1 AND expires_at > now() RETURNING user_id", [sha(req.body.token)]);
  if (!row) return fail(res, 400, "Link galat ya expire ho gaya");
  await q("UPDATE users SET password=$2 WHERE id=$1", [row.user_id, await bcrypt.hash(req.body.password, 10)]);
  ok(res, { message: "Password badal gaya, ab login karo" });
});

// ---------- announcements ----------
const mine = "(target_role=$1 OR target_role='both' OR $1='admin') AND expires_at > now()";
router.get("/announcements/active", auth, async (req, res) => {
  const [a] = await q(`SELECT id, message, pdf_name FROM announcements WHERE ${mine} ORDER BY created_at DESC, id DESC LIMIT 1`, [req.user.role]);
  ok(res, { announcement: a || null });
});
router.get("/announcements/:id/pdf", auth, id, async (req, res) => {
  const [a] = await q(`SELECT pdf FROM announcements WHERE id=$2 AND pdf IS NOT NULL AND ${mine}`, [req.user.role, req.params.id]);
  if (!a) return fail(res, 404, "PDF nahi mili");
  res.type("application/pdf").send(a.pdf);
});
router.post("/announcements", auth, role("admin"),
  body("message").trim().isLength({ min: 1, max: 500 }).withMessage("Message likho"), body("targetRole").isIn(["customer", "driver", "both"]),
  body(["days", "hours", "minutes"]).isInt({ min: 0, max: 365 }).withMessage("Duration sahi likho"), validate, async (req, res) => {
    const { message, targetRole, days, hours, minutes, pdf, pdfName } = req.body;
    if (!(+days || +hours || +minutes)) return fail(res, 400, "Duration 0 se zyada ho");
    const file = pdf ? Buffer.from(String(pdf), "base64") : null;
    if (file && (file.length > 2 * 1024 * 1024 || file.toString("latin1", 0, 4) !== "%PDF")) return fail(res, 400, "Sirf 2 MB tak ki PDF");
    await q("INSERT INTO announcements (message, target_role, expires_at, pdf, pdf_name) VALUES ($1,$2, now() + make_interval(days => $3, hours => $4, mins => $5), $6, $7)",
      [message, targetRole, days, hours, minutes, file, file ? String(pdfName || "notice.pdf").slice(0, 120) : null]);
    ok(res, { message: "Announcement publish ho gaya" });
  });

// ---------- complaints: Pending > Assigned > In Progress > Waiting for User Verification > Resolved/Reopened > Closed ----------
const history = (cid, action, user, remarks) => q("INSERT INTO complaint_history (complaint_id, action, performed_by, remarks) SELECT $1,$2,name,$4 FROM users WHERE id=$3", [cid, action, user, remarks || null]);
const SELECT = `SELECT c.*, 'CAB-' || lpad(c.id::text, 5, '0') AS ticket, u.name AS customer, du.name AS driver,
  (SELECT json_agg(json_build_object('action', h.action, 'by', h.performed_by, 'remarks', h.remarks) ORDER BY h.id) FROM complaint_history h WHERE h.complaint_id=c.id) AS history
  FROM complaints c JOIN users u ON u.id=c.user_id LEFT JOIN drivers d ON d.id=c.driver_id LEFT JOIN users du ON du.id=d.user_id`;

router.get("/complaints", auth, async (req, res) => {
  const where = { admin: "$1::int IS NOT NULL", customer: "c.user_id=$1", driver: "d.user_id=$1" }[req.user.role];
  const complaints = await q(`${SELECT} WHERE ${where} ORDER BY c.id DESC LIMIT 100`, [req.user.id]);
  const extra = {};
  if (req.user.role === "admin") extra.drivers = await q("SELECT d.id, u.name FROM drivers d JOIN users u ON u.id=d.user_id WHERE d.verified ORDER BY u.name");
  if (req.user.role === "customer") extra.rides = await q("SELECT id, pickup_location, drop_location FROM bookings WHERE user_id=$1 AND driver_id IS NOT NULL ORDER BY id DESC LIMIT 20", [req.user.id]);
  ok(res, { complaints, ...extra });
});

router.post("/complaints", auth, role("customer"), body("bookingId").isInt({ min: 1 }).withMessage("Ride chuno"),
  body("subject").trim().isLength({ min: 3, max: 100 }).withMessage("Subject 3-100 characters"), body("description").trim().isLength({ min: 5, max: 1000 }).withMessage("Problem detail me likho"), validate, async (req, res) => {
    const [b] = await q("SELECT id, driver_id FROM bookings WHERE id=$1 AND user_id=$2 AND driver_id IS NOT NULL", [req.body.bookingId, req.user.id]);
    if (!b) return fail(res, 404, "Ride nahi mili");
    if ((await q("SELECT 1 FROM complaints WHERE booking_id=$1 AND status<>'Closed'", [b.id])).length) return fail(res, 409, "Is ride ki complaint pehle se khuli hai");
    const [c] = await q("INSERT INTO complaints (booking_id, user_id, driver_id, subject, description) VALUES ($1,$2,$3,$4,$5) RETURNING id", [b.id, req.user.id, b.driver_id, req.body.subject, req.body.description]);
    await history(c.id, "Created", req.user.id);
    ok(res, { message: "Complaint register ho gayi" });
  });

// har action: kis role ka, kis status se, naya status
const STEPS = {
  assign: { role: "admin", from: ["Pending", "Reopened"], to: "Assigned" },
  accept: { role: "driver", from: ["Assigned"], to: "In Progress" },
  resolve: { role: "driver", from: ["In Progress"], to: "Waiting for User Verification", remarks: true },
  confirm: { role: "customer", from: ["Waiting for User Verification"], to: "Resolved" },
  reject: { role: "customer", from: ["Waiting for User Verification"], to: "Reopened", remarks: true },
  close: { role: "admin", from: ["Resolved"], to: "Closed", remarks: true },
};
router.put("/complaints/:id/:action", auth, id, async (req, res) => {
  const step = Object.hasOwn(STEPS, req.params.action) && STEPS[req.params.action];
  if (!step || step.role !== req.user.role) return fail(res, 403, "Ye action allowed nahi");
  const remarks = String(req.body?.remarks || "").trim().slice(0, 1000);
  if (step.remarks && remarks.length < 3) return fail(res, 400, "Remarks likhna zaroori hai");
  const [c] = await q(`SELECT c.*, d.user_id AS driver_user FROM complaints c LEFT JOIN drivers d ON d.id=c.driver_id WHERE c.id=$1`, [req.params.id]);
  if (!c || (step.role === "customer" && c.user_id !== req.user.id) || (step.role === "driver" && c.driver_user !== req.user.id)) return fail(res, 404, "Complaint nahi mili");
  if (!step.from.includes(c.status)) return fail(res, 409, `Status "${c.status}" par ye nahi ho sakta`);

  let driverId = c.driver_id;
  if (req.params.action === "assign") {
    const [d] = await q("SELECT id FROM drivers WHERE id=$1 AND verified", [Number(req.body?.driverId) || 0]);
    if (!d) return fail(res, 400, "Driver chuno");
    driverId = d.id;
  }
  const [done] = await q("UPDATE complaints SET status=$2, driver_id=$3 WHERE id=$1 AND status=$4 RETURNING id", [c.id, step.to, driverId, c.status]);
  if (!done) return fail(res, 409, "Status badal chuka hai, refresh karo");
  await history(c.id, step.to, req.user.id, remarks);
  const [who] = await q("SELECT user_id FROM drivers WHERE id=$1", [driverId]);
  const to = step.role === "customer" ? who?.user_id : c.user_id;
  if (to) await notify(to, "Complaint update", `CAB-${String(c.id).padStart(5, "0")}: ${step.to}`);
  if (req.params.action === "assign" && who) await notify(who.user_id, "Complaint assigned", `CAB-${String(c.id).padStart(5, "0")} aapko mili hai`);
  ok(res, { message: `Status: ${step.to}` });
});

// ---------- attendance ----------
const ist = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};
const hours = () => ({ start: process.env.ATTENDANCE_START || "09:30", end: process.env.ATTENDANCE_END || "18:00" });

// time khatam hone ke baad jisne mark nahi kiya wo Absent
async function markAbsent() {
  const now = ist();
  if (now.time <= hours().end) return;
  await q("INSERT INTO attendance (driver_id, day, status) SELECT id, $1, 'Absent' FROM drivers WHERE verified ON CONFLICT DO NOTHING", [now.day]);
}
setInterval(() => markAbsent().catch((e) => console.error("Attendance:", e.message)), 60000).unref();

router.get("/attendance", auth, role("driver", "admin"), async (req, res) => {
  const admin = req.user.role === "admin";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : null;
  const rows = await q(`SELECT a.id, to_char(a.day,'YYYY-MM-DD') AS day, a.check_in, a.status, a.photo IS NOT NULL AS has_photo, u.name FROM attendance a
    JOIN drivers d ON d.id=a.driver_id JOIN users u ON u.id=d.user_id WHERE ($1::int IS NULL OR u.id=$1) AND ($2::date IS NULL OR a.day=$2) ORDER BY a.day DESC, a.id DESC LIMIT 100`,
    [admin ? null : req.user.id, date]);
  ok(res, { attendance: rows, today: ist().day, ...hours() });
});
router.post("/attendance", auth, role("driver"), body("mime").isIn(["image/jpeg", "image/png"]).withMessage("JPG ya PNG photo do"), body("data").isBase64(), validate, async (req, res) => {
  const now = ist(), { start, end } = hours();
  if (now.time < start || now.time > end) return fail(res, 400, `Attendance ${start} se ${end} tak lagti hai`);
  const file = Buffer.from(req.body.data, "base64");
  if (file.length > 2 * 1024 * 1024 || !["ffd8ff", "89504e"].includes(file.toString("hex", 0, 3))) return fail(res, 400, "2 MB tak ki asli photo do");
  const [d] = await q("SELECT id FROM drivers WHERE user_id=$1 AND verified", [req.user.id]);
  if (!d) return fail(res, 403, "Pehle verification karwao");
  const rows = await q("INSERT INTO attendance (driver_id, day, check_in, status, photo, mime) VALUES ($1,$2,now(),'Present',$3,$4) ON CONFLICT DO NOTHING RETURNING id", [d.id, now.day, file, req.body.mime]);
  if (!rows[0]) return fail(res, 409, "Aaj ki attendance lag chuki hai");
  ok(res, { message: "Attendance lag gayi" });
});
router.get("/attendance/:id/photo", auth, role("admin"), id, async (req, res) => {
  const [a] = await q("SELECT photo, mime FROM attendance WHERE id=$1 AND photo IS NOT NULL", [req.params.id]);
  if (!a) return fail(res, 404, "Photo nahi hai");
  res.type(a.mime).send(a.photo);
});
router.put("/attendance/:id", auth, role("admin"), id, body("status").isIn(["Present", "Absent", "Leave"]), validate, async (req, res) => {
  await q("UPDATE attendance SET status=$2 WHERE id=$1", [req.params.id, req.body.status]);
  ok(res, { message: "Attendance update" });
});

module.exports = router;
