const validate = require("../middleware/validate");
const { body, param } = require("express-validator");
const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  registerDriver,
  getDriverProfile,
  editDriverProfile,
  changeAvailability,
  getDriverDashboard,
} = require("../controllers/driverController");

const router = express.Router();

router.post(
  "/register",
  authMiddleware,
  roleMiddleware("driver"),
  [body("licenseNumber").trim().notEmpty().withMessage("License number required"), body("experience").isInt({ min: 0 }).withMessage("Experience 0 ya zyada ho")],
  validate,
  registerDriver
);

router.get(
  "/profile",
  authMiddleware,
  roleMiddleware("driver"),
  getDriverProfile
);

router.put(
  "/profile",
  authMiddleware,
  roleMiddleware("driver"),
  [body("licenseNumber").trim().notEmpty().withMessage("License number required"), body("experience").isInt({ min: 0 }).withMessage("Experience 0 ya zyada ho")],
  validate,
  editDriverProfile
);

router.put("/availability", authMiddleware, roleMiddleware("driver"), async (req, res, next) => {
  if (String(req.body.availability) !== "true") return next();
  const { rows } = await require("../config/db").query("SELECT verified FROM drivers WHERE user_id=$1", [req.user.id]);
  if (rows[0] && !rows[0].verified) return res.status(403).json({ success: false, message: "Online hone se pehle documents verify karwao" });
  next();
});

router.put(
  "/availability",
  authMiddleware,
  roleMiddleware("driver"),
  body("availability").isBoolean().withMessage("availability true/false ho"),
  validate,
  changeAvailability
);

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("driver"),
  getDriverDashboard
);

const db = require("../config/db");
const live = require("../realtime");
const driverOnly = [authMiddleware, roleMiddleware("driver")];

router.put("/location", driverOnly,
  body("latitude").isFloat({ min: -90, max: 90 }), body("longitude").isFloat({ min: -180, max: 180 }), validate,
  async (req, res) => {
    const { latitude, longitude } = req.body;
    const { rows } = await db.query("UPDATE drivers SET current_latitude=$1, current_longitude=$2 WHERE user_id=$3 RETURNING id", [latitude, longitude, req.user.id]);
    if (!rows[0]) return res.status(404).json({ success: false, message: "Driver profile not found" });
    const rides = await db.query("SELECT id FROM bookings WHERE driver_id=$1 AND booking_status IN ('Accepted','Ongoing')", [rows[0].id]);
    rides.rows.forEach((r) => live.sendLocation(r.id, { rideId: r.id, lat: Number(latitude), lng: Number(longitude) }));
    res.json({ success: true, message: "Location updated" });
  });

router.get("/earnings", driverOnly, async (req, res) => {
  const { rows } = await db.query(
    `SELECT COUNT(b.id)::int AS "totalRides", COALESCE(SUM(b.estimated_fare),0)::float AS total,
      COALESCE(SUM(b.estimated_fare) FILTER (WHERE b.ride_end_time::date = CURRENT_DATE),0)::float AS today
     FROM drivers d LEFT JOIN bookings b ON b.driver_id=d.id AND b.booking_status='Completed' WHERE d.user_id=$1`, [req.user.id]);
  res.json({ success: true, earnings: rows[0] });
});

module.exports = router;