// backend/staff.json se admin aur driver accounts banata hai: node scripts/seedStaff.js
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { createStaff } = require("../services/staff");

(async () => {
  const list = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "staff.json"), "utf8"));
  for (const account of list) {
    console.log(account.email, (await createStaff(account)) ? "-> ban gaya" : "-> pehle se hai, chhoda");
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
