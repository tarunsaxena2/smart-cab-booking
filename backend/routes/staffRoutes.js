// Admin hi admin/driver account banata aur badalta hai
const express = require("express");
const bcrypt = require("bcryptjs");
const { body, param } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const { createStaff } = require("../services/staff");

const router = express.Router();
router.use("/admin/staff", auth, role("admin"));
const rules = [
  body("name").trim().notEmpty().withMessage("Name likho"),
  body("email").trim().isEmail().withMessage("Sahi email likho"),
  body("phone").optional({ values: "falsy" }).matches(/^[0-9+ -]{7,15}$/).withMessage("Sahi phone number likho"),
];

router.get("/admin/staff", async (req, res) => {
  const { rows } = await db.query("SELECT id, name, email, phone, role FROM users WHERE role IN ('admin','driver') ORDER BY role, id");
  res.json({ success: true, staff: rows });
});

router.post("/admin/staff", rules, body("role").isIn(["admin", "driver"]), body("password").isLength({ min: 6 }).withMessage("Password 6+ characters"), validate, async (req, res) => {
  if (!(await createStaff(req.body))) return res.status(409).json({ success: false, message: "Ye email pehle se hai" });
  res.status(201).json({ success: true, message: "Account ban gaya" });
});

router.put("/admin/staff/:id", param("id").isInt({ min: 1 }), rules, body("password").optional({ values: "falsy" }).isLength({ min: 6 }).withMessage("Password 6+ characters"), validate, async (req, res) => {
  const { name, email, phone, password } = req.body;
  const hash = password ? await bcrypt.hash(password, 10) : null;
  const { rows } = await db.query(
    "UPDATE users SET name=$2, email=$3, phone=$4, password=COALESCE($5, password) WHERE id=$1 AND role IN ('admin','driver') RETURNING id",
    [req.params.id, name, email, phone || null, hash]);
  if (!rows[0]) return res.status(404).json({ success: false, message: "Account nahi mila" });
  res.json({ success: true, message: "Account update ho gaya" });
});

module.exports = router;
