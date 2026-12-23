# Week 3
1. Ek baar: psql -U postgres -d smart_cab_booking -f backend/database/week3.sql
2. backend: npm install && npm run dev
3. client: npm install && npm run dev (http://localhost:5173)
Naye APIs: PUT /bookings/:id/start {otp}, PUT /drivers/location, GET /drivers/earnings, PUT /admin/users/:userId/block {blocked}
Hataye: PUT /bookings/:id/status, DELETE /admin/users, DELETE /admin/drivers
DB check: cd backend && node scripts/checkData.js
