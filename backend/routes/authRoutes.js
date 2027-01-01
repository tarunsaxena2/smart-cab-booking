const validate = require("../middleware/validate");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { name, phone, email } = require("../middleware/fields");
const db = require("../config/db");
const express = require("express");
const { body } = require("express-validator");
const { registerUser, loginUser, getProfile } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Register Route
router.post(
  "/register",
  [
    body("role").optional({ values: "falsy" }).isIn(["customer"]).withMessage("Invalid role"),
    name,
    email,
    phone,
    body("password").isLength({ min: 6 }).withMessage("Password must be 6 or more characters"),
  ],
  validate,
  registerUser
);

// Login Route
router.post(
  "/login",
  [
    body("email").trim().isEmail().withMessage("Please include a valid email"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validate,
  loginUser
);

// Get Profile Route
router.get("/profile", authMiddleware, getProfile);

router.put("/profile", authMiddleware, name, phone, validate, async (req, res) => {
  const { rows } = await db.query(
    "UPDATE users SET name=$1, phone=$2 WHERE id=$3 RETURNING id,name,email,phone,role",
    [req.body.name, req.body.phone, req.user.id]
  );
  res.json({ success: true, message: "Profile update ho gayi", user: rows[0] });
});

router.put(
  "/password",
  authMiddleware,
  body("newPassword").isLength({ min: 6 }).withMessage("Naya password 6+ characters ka ho"),
  validate,
  async (req, res) => {
    const { rows } = await db.query("SELECT password FROM users WHERE id=$1", [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(String(req.body.currentPassword || ""), rows[0].password))) {
      return res.status(400).json({ success: false, message: "Purana password galat hai" });
    }
    await db.query("UPDATE users SET password=$1 WHERE id=$2", [
      await bcrypt.hash(req.body.newPassword, 10),
      req.user.id,
    ]);
    const { rows: [u] } = await db.query(
      "SELECT id, email, role, token_version FROM users WHERE id=$1",
      [req.user.id]
    );
    const token = jwt.sign(
      { id: u.id, email: u.email, role: u.role, tv: u.token_version },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );
    res.json({ success: true, message: "Password badal gaya, baaki devices logout ho gaye", token });
  }
);

// driver/admin signup: sirf pehle se register email, assigned password ke saath
router.post(
  "/activate",
  body("role").isIn(["driver", "admin"]),
  body("email").trim().isEmail().withMessage("Sahi email likho"),
  body("assignedPassword").notEmpty().withMessage("Admin ka diya password likho"),
  name,
  phone,
  body("password").optional({ values: "falsy" }).isLength({ min: 6 }).withMessage("Password 6+ characters"),
  validate,
  async (req, res) => {
    const { role, email, assignedPassword, name, phone, password } = req.body;
    const { rows: [user] } = await db.query(
      "SELECT id, password FROM users WHERE lower(email)=lower($1) AND role=$2",
      [email, role]
    );
    if (!user || !(await bcrypt.compare(String(assignedPassword), user.password))) {
      return res.status(400).json({
        success: false,
        message: "Ye email register nahi hai ya diya gaya password galat hai",
      });
    }
    await db.query(
      "UPDATE users SET name=$2, phone=$3, is_active=TRUE, password=COALESCE($4, password) WHERE id=$1",
      [user.id, name, phone, password ? await bcrypt.hash(password, 10) : null]
    );
    res.json({ success: true, message: "Signup ho gaya" });
  }
);

module.exports = router;