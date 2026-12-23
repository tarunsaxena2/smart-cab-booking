const express = require("express");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const { getAdminDashboard, list, setBlocked } = require("../controllers/adminController");

const router = express.Router();
router.use(auth, role("admin"));
router.get("/dashboard", getAdminDashboard);
["users", "drivers", "bookings", "payments", "reviews"].forEach((name) => router.get(`/${name}`, list(name)));
router.put("/users/:userId/block", setBlocked);

module.exports = router;
