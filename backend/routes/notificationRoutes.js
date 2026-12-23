const validate = require("../middleware/validate");
const { body, param } = require("express-validator");
const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");

const {
  addNotification,
  getMyNotifications,
  readNotification,
} = require("../controllers/notificationController");

const router = express.Router();

// Create Notification
router.post(
  "/",
  authMiddleware,
  require("../middleware/roleMiddleware")("admin"),
  [body("userId").isInt(), body("title").notEmpty(), body("message").notEmpty()],
  validate,
  addNotification
);

// Get My Notifications
router.get(
  "/my",
  authMiddleware,
  getMyNotifications
);

// Mark Notification as Read
router.put(
  "/:id/read",
  authMiddleware,
  param("id").isInt(),
  validate,
  readNotification
);

router.get("/unread-count", authMiddleware, async (req, res) => {
  const { rows } = await require("../config/db").query(
    "SELECT COUNT(*)::int AS count FROM notifications WHERE user_id=$1 AND is_read=FALSE", [req.user.id]);
  res.json({ success: true, count: rows[0].count });
});

module.exports = router;