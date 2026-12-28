const express = require("express");
const { body } = require("express-validator");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const { findDriverByUserId } = require("../models/Driver");
const { getVehiclesByDriver, createVehicle } = require("../models/Vehicle");

const router = express.Router();

router.use(auth, role("driver"), async (req, res, next) => {
  req.driver = await findDriverByUserId(req.user.id);
  if (!req.driver) return res.status(404).json({ success: false, message: "Driver profile not found" });
  next();
});

router.get("/", async (req, res) => {
  res.json({ success: true, vehicles: await getVehiclesByDriver(req.driver.id) });
});

router.post(
  "/",
  [
    body("vehicleType").isIn(["Mini", "Sedan", "SUV"]).withMessage("Type Mini, Sedan ya SUV ho"),
    body("vehicleName").trim().notEmpty().withMessage("Vehicle name required"),
    body("vehicleNumber").trim().notEmpty().withMessage("Vehicle number required"),
    body("seatingCapacity").optional().isInt({ min: 1, max: 10 }),
  ],
  validate,
  async (req, res) => {
    const number = req.body.vehicleNumber.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (number.length < 4 || number.length > 20) return res.status(400).json({ success: false, message: "Sahi vehicle number likho" });
    const db = require("../config/db");
    const same = await db.query("SELECT 1 FROM vehicles WHERE upper(regexp_replace(vehicle_number, '[^A-Za-z0-9]', '', 'g'))=$1", [number]);
    if (same.rows.length) return res.status(409).json({ success: false, message: "Ye gaadi pehle se registered hai" });
    const vehicle = await createVehicle(req.driver.id, { ...req.body, vehicleNumber: number });
    res.status(201).json({ success: true, message: "Vehicle added", vehicle });
  }
);

module.exports = router;
