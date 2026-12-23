const db = require("../config/db");
const { validationResult } = require("express-validator");
const {
  createPayment,
  getPaymentsByBooking,
} = require("../models/Payment");

// Create Payment
const makePayment = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { bookingId, paymentMethod, transactionId } = req.body;

    // Booking isi customer ki honi chahiye; amount database se aata hai
    const found = await db.query(
      "SELECT estimated_fare FROM bookings WHERE id=$1 AND user_id=$2 AND booking_status <> 'Cancelled'",
      [bookingId, req.user.id]
    );
    if (!found.rows[0]) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const existing = await getPaymentsByBooking(bookingId);
    if (existing.length) {
      return res.status(400).json({ success: false, message: "Is booking ka payment pehle hi ho chuka hai" });
    }

    const isCash = paymentMethod === "cash";
    const payment = await createPayment(
      bookingId,
      found.rows[0].estimated_fare,
      paymentMethod,
      isCash ? "Pending" : "Success",
      transactionId
    );

    res.status(201).json({
      success: true,
      message: isCash ? "Cash payment chuna gaya" : "Payment successful (demo)",
      payment,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// Get Payment History
const getPaymentHistory = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const own = await db.query("SELECT user_id FROM bookings WHERE id=$1", [bookingId]);
    if (req.user.role !== "admin" && own.rows[0]?.user_id !== req.user.id) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    const payments = await getPaymentsByBooking(bookingId);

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
  makePayment,
  getPaymentHistory,
};