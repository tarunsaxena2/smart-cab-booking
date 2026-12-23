// Use: node scripts/seedAdmin.js admin@test.com StrongPassword
const bcrypt = require("bcryptjs");
require("dotenv").config();
const db = require("../config/db");

(async () => {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 6) {
    console.log("Use: node scripts/seedAdmin.js <email> <password 6+ chars>");
    process.exit(1);
  }
  await db.query(
    `INSERT INTO users (name, email, password, role) VALUES ('Admin', $1, $2, 'admin')
     ON CONFLICT (email) DO UPDATE SET role='admin', password=$2`,
    [email, await bcrypt.hash(password, 10)]
  );
  console.log("Admin ready:", email);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
