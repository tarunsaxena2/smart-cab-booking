# Smart Cab Booking
React + Vite, Tailwind, Express, PostgreSQL, Socket.IO, Leaflet, Razorpay (test).

## Local setup
1. Naya database: `psql -U postgres -d smartcab -f backend/database/schema.sql`
   Purana database: `week3.sql`, phir `week4.sql` (backend/database)
2. `backend/.env` (.env.example dekho)
3. `cd backend && npm install && npm run dev`
4. `cd client && npm install && npm run dev` (http://localhost:5173)

Demo data: `cd backend && node scripts/seedDemo.js <password>`
Admin: `node scripts/seedAdmin.js <email> <password>`

## Deploy (free limits aur price pehle check karo)
1. Neon par database banao, `schema.sql` chalao.
2. backend folder: `railway login`, `railway init`, `railway up`.
   Variables: DATABASE_URL, DB_SSL=true, JWT_SECRET, CLIENT_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
3. client folder: Vercel me VITE_API_URL=https://<backend>/api set karo, phir `vercel --prod`.
4. CLIENT_URL me Vercel ka URL daalo (aakhir me `/` nahi).

## Docs
docs/API_CONTRACT.md, docs/ER_DIAGRAM.md, docs/postman_collection.json
