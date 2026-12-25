const express = require("express");
const cors = require("cors");
const path = require("path"); // Added path module
require("dotenv").config();

require("./config/db");
const bookingRoutes = require("./routes/bookingRoutes");
const authRoutes = require("./routes/authRoutes");
const driverRoutes = require("./routes/driverRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const server = require("http").createServer(app);
require("./realtime").init(server);

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.set("trust proxy", 1);
app.use(require("helmet")({ contentSecurityPolicy: false }));
app.use(require("./middleware/responseFormat"));
app.use("/api/drivers/documents", express.json({ limit: "3mb" }));
app.use(["/api/announcements", "/api/attendance"], express.json({ limit: "3mb" }));
app.use(express.json());
const rateLimit = require("express-rate-limit");
app.use(["/api/auth/login", "/api/auth/register", "/api/auth/password"], rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: { success: false, message: "Bahut koshish ho gayi, 15 minute baad try karo" } }));
app.get("/api/fare", rateLimit({ windowMs: 60000, limit: 60 }), (req, res) => {
  const km = Number(req.query.km);
  if (!(km > 0 && km <= 2000)) return res.status(400).json({ success: false, message: "Distance 1 se 2000 km ke beech ho" });
  const { RATES, fareFor } = require("./services/fare");
  res.json({ success: true, fares: Object.fromEntries(Object.keys(RATES).map((t) => [t, fareFor(t, km)])) });
});

// Serve static frontend assets (HTML, CSS, JS, images)
app.use(express.static(path.join(__dirname, "../frontend")));

// API Endpoints
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin/accounts", require("./routes/accountRoutes"));
app.use("/api/admin", adminRoutes);
app.use("/api/vehicles", require("./routes/vehicleRoutes"));
app.use("/api", require("./routes/featureRoutes"));
app.use("/api", require("./routes/amcRoutes"));
app.use("/api", require("./routes/staffRoutes"));
app.use("/api", notFound);

// Root fallback route to verify API status or serve index
app.get("/", (req, res) => {
  res.send("Smart Cab Booking Backend Running Successfully");
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});