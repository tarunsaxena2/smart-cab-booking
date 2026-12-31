const express = require("express");
const { body, param, query } = require("express-validator");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const requireVerifiedDriver = require("../middleware/requireVerifiedDriver");
const validate = require("../middleware/validate");
const c = require("../controllers/bookingController");

const router = express.Router();
const STATUS = ["Pending", "Accepted", "Ongoing", "Completed", "Cancelled"];
const id = [param("bookingId").isInt({ min: 1 }).withMessage("Invalid booking id"), validate];
const points = [
  body(["pickup.lat", "drop.lat"]).isFloat({ min: -90, max: 90 }).withMessage("Pickup aur drop map se chuno"),
  body(["pickup.lng", "drop.lng"]).isFloat({ min: -180, max: 180 }).withMessage("Pickup aur drop map se chuno"),
];
const customer = [auth, role("customer")];
const driver = [auth, role("driver")];

router.post("/estimate", customer, points, validate, c.estimate);
router.post("/", customer, points,
  body(["pickupLocation", "dropLocation"]).trim().notEmpty().withMessage("Address required"),
  body("scheduledAt").optional({ values: "falsy" }).isISO8601(), body("cabType").isIn(["Mini", "Sedan", "SUV"]).withMessage("Cab type chuno"), validate, c.createNewBooking);
router.get("/my", customer, query("page").optional().isInt({ min: 1 }), query("limit").optional().isInt({ min: 1, max: 50 }),
  query("status").optional({ values: "falsy" }).isIn(STATUS), validate, c.getMyBookings);
router.get("/stats", customer, c.getStats);
router.get("/requests", driver, c.getRideRequests);
router.get("/driver/my", driver, c.getMyRides);
router.get("/:bookingId", auth, id, c.getRide);
router.put("/:bookingId/cancel", customer, id, body("reason").trim().isLength({ min: 3, max: 200 }).withMessage("Cancel ka reason likho"), validate, c.cancelRide);
router.put("/:bookingId/accept", driver, requireVerifiedDriver, id, c.acceptRide);
router.put("/:bookingId/release", driver, id, body("reason").trim().isLength({ min: 3, max: 200 }).withMessage("Reason likho"), validate, c.releaseRide);
router.put("/:bookingId/start", driver, id, c.startRide);
router.put("/:bookingId/complete", driver, id, c.finishRide);

module.exports = router;