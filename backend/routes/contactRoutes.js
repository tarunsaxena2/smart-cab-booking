const express = require("express");
const fs = require("fs");
const path = require("path");
const rateLimit = require("express-rate-limit");
const { body } = require("express-validator");
const db = require("../config/db");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const { name, phone, email } = require("../middleware/fields");

// table na ho to khud ban jati hai, alag SQL chalane ki zarurat nahi
db.query(fs.readFileSync(path.join(__dirname, "../database/contact.sql"), "utf8")).catch((e) => console.error("Contact table:", e.message));

const router = express.Router();
router.post("/contact", rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, message: { success: false, message: "Bahut messages ho gaye, baad me try karo" } }),
  name, email, phone, body("kind").isIn(["Customer", "Driver", "Other"]), body("comment").trim().isLength({ min: 3, max: 1000 }).withMessage("Comment 3-1000 characters"), validate, async (req, res) => {
    const { kind, comment } = req.body;
    await db.query("INSERT INTO contact_messages (name,email,phone,kind,comment) VALUES ($1,$2,$3,$4,$5)", [req.body.name, req.body.email, req.body.phone, kind, comment]);
    res.json({ success: true, message: "Message mil gaya, shukriya" });
  });
router.get("/admin/contact", auth, role("admin"), async (req, res) => {
  const { rows } = await db.query("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50");
  res.json({ success: true, messages: rows });
});
module.exports = router;
