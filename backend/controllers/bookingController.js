const M = require("../models/Booking");
const { findDriverByUserId } = require("../models/Driver");
const { createNotification } = require("../models/Notification");
const { getRoute } = require("../services/fare");
const { quote } = require("../services/pricing");
const { refund } = require("../services/refund");

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const live = require("../realtime");
// OTP sirf customer ko dikhta hai
const hide = ({ start_otp, share_token, ...b }) => b;
const ok = (res, data, status = 200) => res.status(status).json({ success: true, ...data });
const tries = new Map();
const notify = (b, title, message) => createNotification(b.user_id, title, message).catch((e) => console.error(e.message));

const estimate = async (req, res) => {
  const { distanceKm, path } = await getRoute(req.body.pickup, req.body.drop);
  ok(res, { distanceKm, path, ...(await quote(req.user.id, distanceKm, req.body.promo, req.body.scheduledAt)) });
};

const createNewBooking = async (req, res) => {
  const { distanceKm } = await getRoute(req.body.pickup, req.body.drop); // client ke distance/fare pe bharosa nahi
  const { scheduledAt, cabType, quotedFare } = req.body;
  if (scheduledAt) {
    const mins = (new Date(scheduledAt) - Date.now()) / 60000;
    if (mins < 15 || mins > 7 * 24 * 60) return fail(res, 400, "Schedule 15 minute se 7 din ke beech ho");
  }
  const price = await quote(req.user.id, distanceKm, req.body.promo, scheduledAt);
  if (quotedFare && Number(quotedFare) !== price.fares[cabType]) return fail(res, 409, "Fare badal gaya hai, dobara estimate dekho");
  const booking = await M.createBooking(req.user.id, { ...req.body, distanceKm, fare: price.fares[cabType], discount: price.discounts[cabType], promo: price.promo, surge: price.surge });
  if (!booking) return fail(res, 409, "Aapki ek ride pehle se chal rahi hai");
  live.rideChanged(booking, true);
  ok(res, { message: "Booking created successfully", booking }, 201);
};

const getMyBookings = async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const status = req.query.status || null;
  const bookings = await M.getBookingsByUser(req.user.id, status, limit, (page - 1) * limit);
  const total = await M.countByUser(req.user.id, status);
  ok(res, { bookings, page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

const getStats = async (req, res) => ok(res, { stats: await M.getStats(req.user.id) });

const getRide = async (req, res) => {
  const booking = await M.getBooking(req.params.bookingId);
  let allowed = booking && (req.user.role === "admin" || booking.user_id === req.user.id);
  if (booking && req.user.role === "driver") allowed = booking.driver_id === (await findDriverByUserId(req.user.id))?.id;
  if (!allowed) return fail(res, 404, "Booking not found");
  ok(res, { booking: req.user.role === "customer" ? booking : hide(booking) });
};

const cancelRide = async (req, res) => {
  const booking = await M.cancelBooking(req.params.bookingId, req.user.id, req.body.reason);
  if (!booking) return fail(res, 404, "Ye ride cancel nahi ho sakti");
  const money = await refund(booking.id);
  live.rideChanged(booking);
  const note = { Refunded: " Paisa refund ho gaya.", RefundPending: " Refund pending hai." }[money] || "";
  ok(res, { message: "Ride cancel ho gayi." + note, booking: hide(booking) });
};

// accept, start, complete: sirf driver; customer ko notification
const driverStep = (action, title, message) => async (req, res) => {
  const driver = await findDriverByUserId(req.user.id);
  if (!driver) return fail(res, 404, "Driver profile not found");
  const booking = await action(req, driver);
  if (!booking) return;
  await notify(booking, title, `Ride #${booking.id}: ${message}`);
  live.rideChanged(booking);
  ok(res, { message: title, booking: hide(booking) });
};

const accept = async (req, driver) => {
  const res = req.res;
  if (!driver.availability) return void fail(res, 409, "Pehle Online ho jao");
  if (!driver.verified) return void fail(res, 403, "Pehle documents verify karwao");
  const booking = await M.assignDriverToBooking(req.params.bookingId, driver.id);
  if (!booking) fail(res, 409, "Ride available nahi, ya aapki ek ride chal rahi hai");
  return booking;
};

const start = async (req, driver) => {
  const key = `${driver.id}:${req.params.bookingId}`;
  const t = tries.get(key) || { n: 0, at: 0 };
  if (t.n >= 5 && Date.now() - t.at < 60000) return void fail(req.res, 429, "Bahut galat OTP, 1 minute ruko");
  const booking = await M.startRide(req.params.bookingId, driver.id, String(req.body.otp || ""));
  if (!booking) {
    tries.set(key, { n: t.n >= 5 ? 1 : t.n + 1, at: Date.now() });
    fail(req.res, 400, "OTP galat hai ya ride start nahi ho sakti");
  } else tries.delete(key);
  return booking;
};

const complete = async (req, driver) => {
  const booking = await M.completeRide(req.params.bookingId, driver.id);
  if (!booking) fail(req.res, 409, "Pehle OTP se ride start karo");
  return booking;
};

const releaseRide = async (req, res) => {
  const driver = await findDriverByUserId(req.user.id);
  if (!driver) return fail(res, 404, "Driver profile not found");
  const booking = await M.releaseRide(req.params.bookingId, driver.id);
  if (!booking) return fail(res, 409, "Sirf Accepted ride chhod sakte ho");
  await notify(booking, "Driver ne ride chhod di", `Ride #${booking.id}: ${req.body.reason}. Naya driver dhoondh rahe hain`);
  live.rideChanged(booking, true);
  ok(res, { message: "Ride chhod di", booking: hide(booking) });
};

const getRideRequests = async (req, res) => {
  const driver = await findDriverByUserId(req.user.id);
  const list = driver ? await M.getPendingBookings(driver.id) : [];
  ok(res, { rideRequests: list.map(hide) });
};

const getMyRides = async (req, res) => {
  const driver = await findDriverByUserId(req.user.id);
  if (!driver) return fail(res, 404, "Driver profile not found");
  ok(res, { rides: (await M.getBookingsByDriver(driver.id)).map(hide) });
};

module.exports = {
  releaseRide,
  estimate, createNewBooking, getMyBookings, getStats, getRide, cancelRide, getRideRequests, getMyRides,
  acceptRide: driverStep(accept, "Ride accept ho gayi", "driver aa raha hai"),
  startRide: driverStep(start, "Ride shuru ho gayi", "safar shuru"),
  finishRide: driverStep(complete, "Ride complete ho gayi", "payment aur review karo"),
};
