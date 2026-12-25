// seed-accounts.json ke accounts banata hai: node scripts/seedAccounts.js
// Jo email pehle se hai use nahi chhedta.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("../config/db");

(async () => {
  for (const a of require("../seed-accounts.json")) {
    const { rowCount } = await db.query(
      "INSERT INTO users (name,email,password,role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING",
      [a.name, a.email, await bcrypt.hash(a.password, 10), a.role]);
    console.log(a.email, rowCount ? "-> ban gaya" : "-> pehle se hai, badla nahi");
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
