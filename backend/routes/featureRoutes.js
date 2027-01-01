const express = require("express");
const crypto = require("crypto");
const PDF = require("pdfkit");
const { body, param } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const live = require("../realtime");

const router = express.Router();
const q = async (sql, p) => (await db.query(sql, p)).rows;
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const ok = (res, data = {}) => res.json({ success: true, ...data });
const id = [param("id").isInt({ min: 1 }), validate];
const admin = [auth, role("admin")];
const driver = [auth, role("driver")];

const bookingStatus = (b) => b?.booking_status ?? b?.status;
const bookingOwnerId = (b) => b?.user_id ?? b?.customer_id;

// sirf us ride ka customer aur driver
async function ride(req, res) {
  const [b] = await q(
    `SELECT b.*,
            COALESCE(to_jsonb(b)->>'booking_status', to_jsonb(b)->>'status') AS effective_status,
            COALESCE((to_jsonb(b)->>'user_id')::int, (to_jsonb(b)->>'customer_id')::int) AS owner_user_id,
            COALESCE(to_jsonb(b)->>'drop_location', to_jsonb(b)->>'dropoff_location') AS effective_drop,
            COALESCE((to_jsonb(b)->>'estimated_fare')::numeric, (to_jsonb(b)->>'fare')::numeric, 0) AS effective_fare,
            d.user_id AS driver_user_id,
            u.name AS driver_name
     FROM bookings b
     LEFT JOIN drivers d ON d.id = b.driver_id
     LEFT JOIN users u ON u.id = d.user_id
     WHERE b.id = $1`,
    [req.params.id]
  );
  const ownerId = bookingOwnerId(b);
  if (!b || ![ownerId, b.driver_user_id].includes(req.user.id)) {
    return void fail(res, 404, "Ride not found");
  }
  return b;
}

const chatLimit = require("express-rate-limit")({
  windowMs: 60000,
  limit: 20,
  keyGenerator: (req) => `user-${req.user.id}`,
  message: { success: false, message: "Bahut jaldi message bhej rahe ho" },
});
const active = (b) => ["Accepted", "Ongoing"].includes(bookingStatus(b));

// ---- chat ----
router.get("/rides/:id/messages", auth, id, async (req, res) => {
  if (!(await ride(req, res))) return;
  const rows = await q(
    "SELECT id, sender_id, body FROM messages WHERE booking_id=$1 ORDER BY id DESC LIMIT 50",
    [req.params.id]
  );
  ok(res, { messages: rows.reverse() });
});

router.post(
  "/rides/:id/messages",
  auth,
  chatLimit,
  id,
  body("text").isString().trim().isLength({ min: 1, max: 500 }).withMessage("Message 1-500 characters"),
  validate,
  async (req, res) => {
    const b = await ride(req, res);
    if (!b) return;
    if (!active(b)) return fail(res, 409, "Chat sirf chalu ride me");
    await q("INSERT INTO messages (booking_id, sender_id, body) VALUES ($1,$2,$3)", [
      b.id,
      req.user.id,
      req.body.text,
    ]);
    live.emit([bookingOwnerId(b), b.driver_user_id].filter(Boolean), "chat", { rideId: b.id });
    ok(res);
  }
);

// ---- SOS aur share ----
router.post("/rides/:id/sos", auth, id, async (req, res) => {
  const b = await ride(req, res);
  if (!b) return;
  if (!active(b)) return fail(res, 409, "SOS sirf chalu ride me");
  const fresh = await q(
    "INSERT INTO sos_alerts (booking_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id",
    [b.id, req.user.id]
  );
  if (!fresh.length) {
    return ok(res, { message: "Alert pehle hi admin ko ja chuka hai. Khatre me ho to 112 par call karo." });
  }
  await q(
    "INSERT INTO notifications (user_id, title, message) SELECT id, 'SOS alert', $1 FROM users WHERE role='admin'",
    [`Ride #${b.id} par SOS`]
  );
  live.emit([], "ride:changed", { id: b.id }, "admin");
  ok(res, { message: "Admin ko alert bhej diya. Khatre me ho to 112 par call karo." });
});

router.post("/rides/:id/share", auth, id, async (req, res) => {
  const b = await ride(req, res);
  if (!b) return;
  const token = b.share_token || crypto.randomBytes(24).toString("hex");
  await q("UPDATE bookings SET share_token=$2 WHERE id=$1", [b.id, token]);
  ok(res, { token });
});

router.get("/share/:token", async (req, res) => {
  const [r] = await q(
    `SELECT COALESCE(to_jsonb(b)->>'booking_status', to_jsonb(b)->>'status') AS status,
            b.pickup_location AS pickup,
            COALESCE(to_jsonb(b)->>'drop_location', to_jsonb(b)->>'dropoff_location') AS destination,
            split_part(u.name,' ',1) AS driver,
            d.current_latitude AS lat,
            d.current_longitude AS lng,
            (SELECT vehicle_number FROM vehicles v WHERE v.driver_id=d.id ORDER BY v.id DESC LIMIT 1) AS vehicle
     FROM bookings b
     LEFT JOIN drivers d ON d.id=b.driver_id
     LEFT JOIN users u ON u.id=d.user_id
     WHERE b.share_token=$1
       AND COALESCE(to_jsonb(b)->>'booking_status', to_jsonb(b)->>'status') IN ('Pending','Accepted','Ongoing')`,
    [req.params.token]
  );
  if (!r) return fail(res, 404, "Ride khatam ho gayi ya link galat hai");
  ok(res, { ride: r });
});

// ---- PDF receipt ----
router.get("/rides/:id/receipt", auth, id, async (req, res) => {
  const b = await ride(req, res);
  if (!b) return;
  if (bookingStatus(b) !== "Completed") return fail(res, 409, "Receipt ride complete hone par milegi");
  const [p] = await q("SELECT * FROM payments WHERE booking_id=$1 ORDER BY id DESC LIMIT 1", [b.id]);
  const paymentStatus = p?.payment_status ?? p?.status;
  res.type("application/pdf").attachment(`receipt-${b.id}.pdf`);
  const doc = new PDF({ margin: 50 });
  doc.pipe(res);
  doc.fontSize(22).text("Smart Cab - Ride Receipt").moveDown().fontSize(12);
  [
    ["Ride", `#${b.id}`],
    ["Pickup", b.pickup_location],
    ["Drop", b.effective_drop || "-"],
    ["Cab", b.cab_type || "-"],
    ["Distance", `${b.distance_km ?? "-"} km`],
    ["Driver", b.driver_name || "-"],
    ["Surge", `${b.surge ?? 1}x`],
    ["Discount", `Rs. ${b.discount ?? 0}`],
    ["Total", `Rs. ${b.effective_fare ?? 0}`],
    ["Payment", p ? `${p.payment_method} (${paymentStatus})` : "Not paid"],
  ].forEach(([k, v]) => doc.text(`${k}: ${v}`));
  doc.end();
});

// ---- driver documents ----
const TYPES = { "image/jpeg": "ffd8ff", "image/png": "89504e47", "application/pdf": "25504446" };
router.get("/drivers/documents", driver, async (req, res) => {
  const [d] = await q("SELECT id, verified FROM drivers WHERE user_id=$1", [req.user.id]);
  if (!d) return fail(res, 404, "Pehle driver profile banao");
  ok(res, {
    verified: d.verified,
    documents: await q("SELECT kind, status FROM documents WHERE driver_id=$1", [d.id]),
  });
});

router.post(
  "/drivers/documents",
  driver,
  body("kind").isIn(["license", "rc"]),
  body("mime").isIn(Object.keys(TYPES)).withMessage("Sirf JPG, PNG ya PDF"),
  body("data").isBase64(),
  validate,
  async (req, res) => {
    const file = Buffer.from(req.body.data, "base64");
    if (file.length > 2 * 1024 * 1024) return fail(res, 400, "File 2 MB se chhoti ho");
    if (!file.toString("hex", 0, 4).startsWith(TYPES[req.body.mime])) {
      return fail(res, 400, "File type match nahi karta");
    }
    const [d] = await q("SELECT id FROM drivers WHERE user_id=$1", [req.user.id]);
    if (!d) return fail(res, 404, "Pehle driver profile banao");
    await q(
      `INSERT INTO documents (driver_id, kind, mime, data) VALUES ($1,$2,$3,$4)
       ON CONFLICT (driver_id, kind) DO UPDATE SET mime=$3, data=$4, status='Pending'`,
      [d.id, req.body.kind, req.body.mime, file]
    );
    await q("UPDATE drivers SET verified=FALSE, availability=FALSE WHERE id=$1", [d.id]);
    ok(res, { message: "Upload ho gaya, admin approval ka wait karo" });
  }
);

// ---- admin ----
router.get("/admin/extras", admin, async (req, res) =>
  ok(res, {
    documents: await q(
      `SELECT x.id, x.driver_id, x.kind, x.status, u.name, d.license_number
       FROM documents x
       JOIN drivers d ON d.id=x.driver_id
       JOIN users u ON u.id=d.user_id
       WHERE x.status='Pending'
       ORDER BY x.driver_id`
    ),
    vehicles: await q(
      `SELECT v.id,
              COALESCE(to_jsonb(v)->>'vehicle_type', to_jsonb(v)->>'type', to_jsonb(v)->>'category', '') AS vehicle_type,
              COALESCE(to_jsonb(v)->>'vehicle_name', to_jsonb(v)->>'model', '') AS vehicle_name,
              COALESCE(to_jsonb(v)->>'vehicle_number', to_jsonb(v)->>'plate_number', to_jsonb(v)->>'registration_number', '') AS vehicle_number,
              u.name
       FROM vehicles v
       JOIN drivers d ON d.id=v.driver_id
       JOIN users u ON u.id=d.user_id
       WHERE NOT COALESCE((to_jsonb(v)->>'approved')::boolean, FALSE)
         AND COALESCE((to_jsonb(v)->>'is_active')::boolean, TRUE)
       ORDER BY v.id`
    ),
    promos: await q("SELECT * FROM promos ORDER BY id DESC"),
    alerts: await q(
      `SELECT s.id, s.booking_id, u.name, u.phone
       FROM sos_alerts s
       JOIN users u ON u.id=s.user_id
       WHERE NOT s.resolved
       ORDER BY s.id DESC`
    ),
  })
);

router.get("/admin/documents/:id", admin, id, async (req, res) => {
  const [x] = await q("SELECT mime, data FROM documents WHERE id=$1", [req.params.id]);
  if (!x) return fail(res, 404, "Document nahi mila");
  res.type(x.mime).send(x.data);
});

router.put("/admin/drivers/:id/verify", admin, id, body("approve").isBoolean(), validate, async (req, res) => {
  const approve = req.body.approve === true;
  await q("UPDATE documents SET status=$2 WHERE driver_id=$1 AND status='Pending'", [
    req.params.id,
    approve ? "Approved" : "Rejected",
  ]);
  const [d] = await q(
    `UPDATE drivers
     SET verified=(SELECT COUNT(*)=2 FROM documents WHERE driver_id=$1 AND status='Approved')
     WHERE id=$1
     RETURNING user_id, verified`,
    [req.params.id]
  );
  if (!d) return fail(res, 404, "Driver nahi mila");
  await q("INSERT INTO notifications (user_id, title, message) VALUES ($1,'Verification',$2)", [
    d.user_id,
    d.verified ? "Aap verified ho gaye" : "Dono documents (license aur RC) approve hone zaroori hain",
  ]);
  ok(res, {
    message: d.verified ? "Driver verified" : approve ? "Approve hua, dusra document baaki hai" : "Reject ho gaya",
  });
});

router.put("/admin/vehicles/:id", admin, id, body("approve").isBoolean(), validate, async (req, res) => {
  const approve = req.body.approve === true;
  const [v] = await q("UPDATE vehicles SET approved=$2, is_active=$2 WHERE id=$1 RETURNING driver_id", [
    req.params.id,
    approve,
  ]);
  if (!v) return fail(res, 404, "Gaadi nahi mili");
  await q(
    "INSERT INTO notifications (user_id, title, message) SELECT user_id, 'Gaadi', $2 FROM drivers WHERE id=$1",
    [v.driver_id, approve ? "Gaadi approve ho gayi" : "Gaadi reject ho gayi"]
  );
  ok(res, { message: approve ? "Gaadi approve" : "Gaadi reject" });
});

router.post(
  "/admin/promos",
  admin,
  body("code").trim().isAlphanumeric().isLength({ min: 3, max: 20 }).withMessage("Code 3-20 letters/numbers"),
  body("percent").isInt({ min: 1, max: 90 }).withMessage("Percent 1-90"),
  body("maxDiscount").isInt({ min: 1 }).withMessage("Max discount likho"),
  validate,
  async (req, res) => {
    await q("INSERT INTO promos (code, percent, max_discount) VALUES ($1,$2,$3)", [
      req.body.code.toUpperCase(),
      req.body.percent,
      req.body.maxDiscount,
    ]);
    ok(res, { message: "Promo ban gaya" });
  }
);

router.put("/admin/promos/:id", admin, id, async (req, res) => {
  await q("UPDATE promos SET active=NOT active WHERE id=$1", [req.params.id]);
  ok(res, { message: "Promo update" });
});

router.put("/admin/sos/:id", admin, id, async (req, res) => {
  await q("UPDATE sos_alerts SET resolved=TRUE WHERE id=$1", [req.params.id]);
  ok(res, { message: "Resolved" });
});

module.exports = router;