const path = require("path");
const express = require("express");
const cors = require("cors");
const { exec } = require("child_process");
require("dotenv").config();
process.env.TZ = process.env.TZ || "Asia/Kolkata";

require("./config/db");
const bookingRoutes = require("./routes/bookingRoutes");
const authRoutes = require("./routes/authRoutes");
const driverRoutes = require("./routes/driverRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const documentRoutes = require("./routes/documentRoutes");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const server = require("http").createServer(app);
require("./realtime").init(server);

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.set("trust proxy", Number(process.env.TRUST_PROXY) || false);
app.use(require("helmet")({ contentSecurityPolicy: false }));
app.use(require("./middleware/responseFormat"));
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), require("./routes/webhook"));
app.use("/api/drivers/documents", express.json({ limit: "3mb" }));
app.use(["/api/announcements", "/api/attendance"], express.json({ limit: "3mb" }));
app.use(express.json());
const rateLimit = require("express-rate-limit");
app.use(
  ["/api/auth/login", "/api/auth/register", "/api/auth/password", "/api/auth/activate"],
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { success: false, message: "Bahut koshish ho gayi, 15 minute baad try karo" },
  })
);
app.use(
  "/api/auth/register",
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: Number(process.env.SIGNUP_LIMIT) || 5,
    message: { success: false, message: "Is network se bahut signup ho gaye, ek ghante baad try karo" },
  })
);
app.get("/api/fare", rateLimit({ windowMs: 60000, limit: 60 }), (req, res) => {
  const km = Number(req.query.km);
  if (!(km > 0 && km <= 2000)) {
    return res.status(400).json({ success: false, message: "Distance 1 se 2000 km ke beech ho" });
  }
  const { RATES, fareFor } = require("./services/fare");
  res.json({ success: true, fares: Object.fromEntries(Object.keys(RATES).map((t) => [t, fareFor(t, km)])) });
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/bookings", bookingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/vehicles", require("./routes/vehicleRoutes"));
app.use("/api", require("./routes/featureRoutes"));
app.use("/api", require("./routes/amcRoutes"));
app.use("/api", require("./routes/staffRoutes"));
app.use("/api", require("./routes/contactRoutes"));
app.use("/api", notFound);

app.get("/", (req, res) => {
  res.send("Smart Cab Booking Backend Running Successfully");
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const { expirePending } = require("./services/rides");
const { retryRefunds } = require("./services/refund");
setInterval(() => retryRefunds().catch((e) => console.error("Refund retry:", e.message)), 10 * 60 * 1000).unref();
setInterval(() => expirePending().catch((e) => console.error("Expiry:", e.message)), 60000).unref();

server.listen(PORT, () => {
  const url = process.env.CLIENT_URL || `http://localhost:${PORT}`;
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🏠 Opening Home Page: ${url}`);
  const cmd =
    process.platform === "win32"
      ? `cmd /c start "" "${url}"`
      : process.platform === "darwin"
      ? `open "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd, (err) => {
    if (err) console.error("Could not auto-open browser:", err.message);
  });
});