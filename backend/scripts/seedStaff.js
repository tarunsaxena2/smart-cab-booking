// backend/staff.json se admin aur driver accounts banata hai: node scripts/seedStaff.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { createStaff } = require("../services/staff");

(async () => {
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "staff.json"), "utf8"));
  for (const account of list) {
    if (await createStaff(account)) console.log(account.email, "-> ban gaya");
    else if (process.argv.includes("--reset")) {
      // staff.json wala password aur role dobara lagao
      const { rows: [u] } = await db.query("UPDATE users SET password=$2, role=$3, is_active=TRUE WHERE lower(email)=lower($1) RETURNING id",
        [account.email, await bcrypt.hash(account.password, 10), account.role]);
      if (account.role === "driver") {
        await db.query("INSERT INTO drivers (user_id, license_number, experience, verified, availability) SELECT $1,$2,0,FALSE,FALSE WHERE NOT EXISTS (SELECT 1 FROM drivers WHERE user_id=$1)", [u.id, `UPDATE-ME-${u.id}`]);
      }
      console.log(account.email, "-> password reset");
    } else console.log(account.email, "-> pehle se hai, chhoda (password badalne ke liye --reset)");
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
