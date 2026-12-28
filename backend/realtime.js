const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const db = require("./config/db");

let io = null;
const RIDE = "SELECT b.user_id, d.user_id AS driver_user_id FROM bookings b LEFT JOIN drivers d ON d.id=b.driver_id WHERE b.id=$1";

function init(server) {
  io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" } });
  io.use(async (socket, next) => {
    try {
      const { id, tv = 0 } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const { rows } = await db.query("SELECT id, role, is_active, token_version FROM users WHERE id=$1", [id]);
      if (!rows[0] || rows[0].is_active === false || rows[0].token_version !== tv) throw new Error("blocked");
      socket.user = rows[0];
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role === "admin") socket.join("admin");
    // ride room me sirf us ride ka customer aur driver
    socket.on("ride:join", async (rideId) => {
      if (!Number.isInteger(rideId) || rideId < 1 || rideId > 2147483647) return;
      try {
        const { rows } = await db.query(RIDE, [rideId]);
        const r = rows[0];
        if (r && [r.user_id, r.driver_user_id].includes(socket.user.id)) socket.join(`ride:${rideId}`);
      } catch (e) {
        console.error(e.message);
      }
    });
  });
}

// status badalne par customer, driver, admin aur online drivers ko khabar
async function rideChanged(booking, isNew = false) {
  if (!io || !booking) return;
  try {
    const { rows } = await db.query(RIDE, [booking.id]);
    const online = await db.query("SELECT user_id FROM drivers WHERE availability=TRUE");
    const event = { id: booking.id, status: booking.booking_status };
    const people = [rows[0]?.user_id, rows[0]?.driver_user_id].filter(Boolean).map((id) => `user:${id}`);
    io.to([...people, "admin", ...online.rows.map((d) => `user:${d.user_id}`)]).emit("ride:changed", event);
    if (isNew && online.rows.length) io.to(online.rows.map((d) => `user:${d.user_id}`)).emit("ride:new", event);
  } catch (e) {
    console.error(e.message);
  }
}
const sendLocation = (rideId, point) => io?.to(`ride:${rideId}`).emit("driver:location", point);
const kick = (userId) => io?.in(`user:${userId}`).disconnectSockets(true);

const emit = (userIds, name, data, room) => {
  const rooms = [...userIds.filter(Boolean).map((i) => `user:${i}`), ...(room ? [room] : [])];
  if (rooms.length) io?.to(rooms).emit(name, data);
};

module.exports = { emit, init, rideChanged, sendLocation, kick };
