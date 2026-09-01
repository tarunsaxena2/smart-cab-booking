const db = require("../config/db");
const { getAllUsers, deleteUserById } = require("../models/User");
const { getAllDrivers, deleteDriverById } = require("../models/Driver");
const { getAllBookings } = require("../models/Booking");
const { getAllPayments } = require("../models/Payment");

const getAdminDashboard = async (req, res) => {
  try {
    const users = await db.query("SELECT COUNT(*) FROM users WHERE role = 'user'");
    const drivers = await db.query("SELECT COUNT(*) FROM users WHERE role = 'driver'");
    const bookings = await db.query("SELECT COUNT(*) FROM bookings");
    const completedRides = await db.query("SELECT COUNT(*) FROM bookings WHERE booking_status = 'Completed'");
    const pendingRides = await db.query("SELECT COUNT(*) FROM bookings WHERE booking_status = 'Pending'");
    const revenue = await db.query("SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status = 'Success'");

    res.status(200).json({
      success: true,
      dashboard: {
        totalUsers: Number(users.rows[0].count),
        totalDrivers: Number(drivers.rows[0].count),
        totalBookings: Number(bookings.rows[0].count),
        completedRides: Number(completedRides.rows[0].count),
        pendingRides: Number(pendingRides.rows[0].count),
        totalRevenue: Number(revenue.rows[0].coalesce),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ---- Users ----
const listUsers = async (req, res) => {
  try {
    const users = await getAllUsers();

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const removeUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (Number(userId) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    const deleted = await deleteUserById(userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ---- Drivers ----
const listDrivers = async (req, res) => {
  try {
    const drivers = await getAllDrivers();

    res.status(200).json({
      success: true,
      drivers,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

const removeDriver = async (req, res) => {
  try {
    const { driverId } = req.params;

    const deleted = await deleteDriverById(driverId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Driver not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Driver deleted successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ---- Bookings ----
const listBookings = async (req, res) => {
  try {
    const bookings = await getAllBookings();

    res.status(200).json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ---- Payments ----
const listPayments = async (req, res) => {
  try {
    const payments = await getAllPayments();

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

module.exports = {
  getAdminDashboard,
  listUsers,
  removeUser,
  listDrivers,
  removeDriver,
  listBookings,
  listPayments,
};
