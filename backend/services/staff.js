const bcrypt = require("bcryptjs");
const db = require("../config/db");

// naya admin/driver; email pehle se ho to null (password overwrite nahi hota)
async function createStaff({ name, email, phone, password, role }) {
  const { rows } = await db.query(
    "INSERT INTO users (name, email, phone, password, role) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING RETURNING id",
    [name, email.trim().toLowerCase(), phone || null, await bcrypt.hash(password, 10), role]);
  if (!rows[0]) return null;
  if (role === "driver") {
    await db.query("INSERT INTO drivers (user_id, license_number, experience, verified, availability) VALUES ($1,$2,0,FALSE,FALSE)", [rows[0].id, `UPDATE-ME-${rows[0].id}`]);
  }
  return rows[0];
}
module.exports = { createStaff };
