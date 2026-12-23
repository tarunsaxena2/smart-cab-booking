const db = require("../config/db");
const { validationResult } = require("express-validator");
const {
  createReview,
  getReviewsByDriver,
} = require("../models/Review");

// Create Review
const addReview = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { bookingId, rating, comment } = req.body;

    // Sirf apni completed ride; driver database se aata hai
    const found = await db.query(
      "SELECT driver_id FROM bookings WHERE id=$1 AND user_id=$2 AND booking_status='Completed'",
      [bookingId, req.user.id]
    );
    if (!found.rows[0]) {
      return res.status(404).json({ success: false, message: "Completed ride nahi mili" });
    }

    const done = await db.query("SELECT 1 FROM reviews WHERE booking_id=$1", [bookingId]);
    if (done.rows.length) {
      return res.status(400).json({ success: false, message: "Is ride ka review pehle hi de diya hai" });
    }

    const review = await createReview(
      bookingId,
      req.user.id,
      found.rows[0].driver_id,
      rating,
      comment
    );

    await db.query("UPDATE drivers SET rating=(SELECT ROUND(AVG(rating),2) FROM reviews WHERE driver_id=$1) WHERE id=$1", [found.rows[0].driver_id]);

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      review,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// Get Driver Reviews
const getDriverReviews = async (req, res) => {
  try {
    const { driverId } = req.params;

    const reviews = await getReviewsByDriver(driverId);

    res.status(200).json({
      success: true,
      reviews,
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
  addReview,
  getDriverReviews,
};