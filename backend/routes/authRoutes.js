const validate = require("../middleware/validate");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const express = require("express");
const { body, param } = require("express-validator");
const { registerUser, loginUser, getProfile } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Register Route
router.post(
  "/register",
  [
    body("role").optional({ values: "falsy" }).isIn(["customer", "driver"]).withMessage("Invalid role"),
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Please include a valid email"),
    body("phone").notEmpty().withMessage("Phone number is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be 6 or more characters"),
  ],
  validate,
  registerUser
);

// Login Route
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Please include a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  loginUser
);

// Get Profile Route
router.get("/profile", authMiddleware, getProfile);

router.put("/profile", authMiddleware,
  body("name").trim().notEmpty().withMessage("Name required"), body("phone").trim().notEmpty().withMessage("Phone required"),
  validate, async (req, res) => {
    const { rows } = await db.query("UPDATE users SET name=$1, phone=$2 WHERE id=$3 RETURNING id,name,email,phone,role",
      [req.body.name, req.body.phone, req.user.id]);
    res.json({ success: true, message: "Profile update ho gayi", user: rows[0] });
  });

router.put("/password", authMiddleware,
  body("newPassword").isLength({ min: 6 }).withMessage("Naya password 6+ characters ka ho"),
  validate, async (req, res) => {
    const { rows } = await db.query("SELECT password FROM users WHERE id=$1", [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(String(req.body.currentPassword || ""), rows[0].password))) {
      return res.status(400).json({ success: false, message: "Purana password galat hai" });
    }
    await db.query("UPDATE users SET password=$1 WHERE id=$2", [await bcrypt.hash(req.body.newPassword, 10), req.user.id]);
    res.json({ success: true, message: "Password badal gaya" });
  });

module.exports = router;