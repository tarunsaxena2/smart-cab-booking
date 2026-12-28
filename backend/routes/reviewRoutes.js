const validate = require("../middleware/validate");
const express = require("express");
const { body, param } = require("express-validator");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  addReview,
} = require("../controllers/reviewController");

const router = express.Router();

router.post(
  "/",
  authMiddleware,
  roleMiddleware("customer"),
  [
    body("bookingId").isInt({ min: 1, max: 2147483647 }).withMessage("Booking ID is required"),
    body("driverId").isInt({ min: 1, max: 2147483647 }).withMessage("Driver ID is required"),
    body("rating")
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be between 1 and 5"),
  ],
  validate,
  addReview
);

// sirf wahi driver ya admin; andar ke user/booking IDs nahi bheje jate
router.get("/driver/:driverId", authMiddleware, roleMiddleware("driver", "admin"), param("driverId").isInt({ min: 1, max: 2147483647 }), validate, async (req, res) => {
  const db = require("../config/db");
  const { rows: [d] } = await db.query("SELECT user_id FROM drivers WHERE id=$1", [req.params.driverId]);
  if (!d || (req.user.role === "driver" && d.user_id !== req.user.id)) return res.status(404).json({ success: false, message: "Driver not found" });
  const { rows } = await db.query("SELECT id, rating, comment, created_at FROM reviews WHERE driver_id=$1 ORDER BY id DESC LIMIT 50", [req.params.driverId]);
  res.json({ success: true, reviews: rows });
});

module.exports = router;