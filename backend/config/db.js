const { Pool } = require("pg");
require("dotenv").config();

// DATABASE_URL (Neon) ho to wahi, warna local DB_* values
const config = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : { host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD };
if (process.env.DB_SSL === "true") config.ssl = { rejectUnauthorized: true };

// "aaj" aur timestamps hamesha IST me
config.options = "-c TimeZone=Asia/Kolkata";
const pool = new Pool(config);
pool.on("error", (e) => console.error("Database error:", e.message));
pool.query("SELECT 1")
  .then(() => console.log("✅ PostgreSQL Connected Successfully"))
  .catch((e) => console.error("❌ Database Connection Failed:", e.message));

module.exports = pool;
