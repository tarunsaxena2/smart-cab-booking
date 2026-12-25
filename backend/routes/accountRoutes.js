const express = require("express");
const bcrypt = require("bcryptjs");
const { body, param } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
router.use(auth, role("admin"));

const fields = [
  body("name").trim().notEmpty().withMessage("Name likho"),
  body("email").trim().isEmail().withMessage("Sahi email likho"),
  body("phone").optional({ values: "falsy" }).trim().isLength({ min: 10, max: 15 }).withMessage("Phone 10-15 digit"),
];
const strong = () => body("password").isLength({ min: 6 }).withMessage("Password 6+ characters");

router.get("/", async (req, res) => {
  const { rows } = await db.query("SELECT id,name,email,phone,role FROM users WHERE role IN ('admin','driver') ORDER BY role, id");
  res.json({ success: true, accounts: rows });
});

router.post("/", fields, body("role").isIn(["admin", "driver"]), strong(), validate, async (req, res) => {
  const { name, email, phone, password, role: newRole } = req.body;
  await db.query("INSERT INTO users (name,email,phone,password,role) VALUES ($1,$2,$3,$4,$5)",
    [name, email, phone || null, await bcrypt.hash(password, 10), newRole]);
  res.status(201).json({ success: true, message: "Account ban gaya" });
});

// password khaali ho to purana hi rahta hai
router.put("/:id", param("id").isInt(), fields, strong().optional({ values: "falsy" }), validate, async (req, res) => {
  const { name, email, phone, password } = req.body;
  const { rowCount } = await db.query(
    "UPDATE users SET name=$2, email=$3, phone=$4, password=COALESCE($5,password) WHERE id=$1 AND role IN ('admin','driver')",
    [req.params.id, name, email, phone || null, password ? await bcrypt.hash(password, 10) : null]);
  if (!rowCount) return res.status(404).json({ success: false, message: "Account nahi mila" });
  res.json({ success: true, message: "Account update ho gaya" });
});

module.exports = router;
