const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  getAdminDashboard,
  listUsers,
  removeUser,
  listDrivers,
  removeDriver,
  listBookings,
  listPayments,
} = require("../controllers/adminController");

const router = express.Router();

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("admin"),
  getAdminDashboard
);

// Users
router.get(
  "/users",
  authMiddleware,
  roleMiddleware("admin"),
  listUsers
);

router.delete(
  "/users/:userId",
  authMiddleware,
  roleMiddleware("admin"),
  removeUser
);

// Drivers
router.get(
  "/drivers",
  authMiddleware,
  roleMiddleware("admin"),
  listDrivers
);

router.delete(
  "/drivers/:driverId",
  authMiddleware,
  roleMiddleware("admin"),
  removeDriver
);

// Bookings
router.get(
  "/bookings",
  authMiddleware,
  roleMiddleware("admin"),
  listBookings
);

// Payments
router.get(
  "/payments",
  authMiddleware,
  roleMiddleware("admin"),
  listPayments
);

module.exports = router;
