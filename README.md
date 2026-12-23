<div align="center">

# 🚕 Smart Cab Booking

### Book • Track • Ride • Pay

A full-stack cab booking web app with live tracking, OTP-secured rides and three role-based dashboards.

![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-0F766E?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-241247?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay_Test-FFC933?style=for-the-badge&logo=razorpay&logoColor=241247)

</div>

---

## ✨ Features

| 🧍 Customer | 🚖 Driver | 🛡️ Admin |
|---|---|---|
| 🗺️ Map-based pickup and drop | 🟢 Online / offline toggle | 📊 Stats and 7-day charts |
| 💰 Server-calculated fare | 🔔 Live ride requests | 🔍 Search and pagination |
| 📍 Live driver tracking | 🔐 OTP to start a ride | 🚫 Block / unblock accounts |
| 💳 Cash or Razorpay (test) | 📈 Earnings summary | 🧾 Rides and payments |
| ⭐ Ratings and receipts | 🚗 Vehicle details | 💬 Review list |

## 📸 Screenshots

| Home | Admin |
|---|---|
| ![Home](docs/screenshots/01-landing.png) | ![Admin](docs/screenshots/08-admin.png) |
| **Driver request** | **Checkout** |
| ![Driver](docs/screenshots/06-driver-request.png) | ![Checkout](docs/screenshots/05-checkout.png) |

🎬 [Demo video](docs/demo/demo.webm) · 📑 [Presentation](docs/Smart_Cab_Presentation.pptx)

## 🔄 Ride lifecycle

```mermaid
flowchart LR
  A([🟡 Pending]) --> B([🔵 Accepted]) -->|OTP| C([🟣 Ongoing]) --> D([🟢 Completed])
  A --> X([🔴 Cancelled])
  B --> X
```

## 🏗️ Architecture

```mermaid
flowchart LR
  UI[⚛️ React client] <-->|REST + Socket.IO| API[🟩 Express server]
  API --> DB[(🐘 PostgreSQL)]
  API --> OSRM[🛣️ OSRM routing]
  API --> RZP[💳 Razorpay]
  UI --> OSM[🗺️ OpenStreetMap]
```

## 🚀 Quick start

**You need:** Node.js 18+ and PostgreSQL.

```bash
git clone https://github.com/tarunsaxena2/smart-cab-booking.git
cd smart-cab-booking
createdb -U postgres smartcab
psql -U postgres -d smartcab -f backend/database/schema.sql
```

> Existing database? Run `backend/database/week3.sql`, then `week4.sql` instead.

Copy `backend/.env.example` to `backend/.env` and fill in your values.

```bash
# Terminal 1
cd backend && npm install && npm run dev

# Terminal 2
cd client && npm install && npm run dev
```

🌐 Open **http://localhost:5173**

```bash
# Optional, run inside backend/
node scripts/seedAdmin.js <email> <password>
node scripts/seedDemo.js <password>
```

## 🔒 Security

- 🔑 JWT authentication with role and ownership checks
- 🧱 Helmet, rate-limited login and input validation
- ✅ Fare and payment amount come from the server
- ✍️ Razorpay signature verification

## 📁 Project structure

```text
smart-cab-booking/
├── backend/    Express API, database, scripts
├── client/     React app
├── docs/       API contract, ER diagram, style guide
└── frontend/   Old HTML pages (retired)
```

📚 [API contract](docs/API_CONTRACT.md) · [ER diagram](docs/ER_DIAGRAM.md)

## ☁️ Deployment

| Part | Service | Settings |
|---|---|---|
| Database | Neon | Run `schema.sql` |
| Backend | Railway | `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `CLIENT_URL`, Razorpay keys |
| Frontend | Vercel | `VITE_API_URL=https://<backend>/api` |

## 🧭 Roadmap

- [x] Auth, booking, live tracking, dashboards
- [x] Payments (test mode) and reviews
- [ ] Public deployment
- [x] Screenshots, demo video and slides
- [ ] Refunds for cancelled paid rides

---

<div align="center">

Made with 💛 by **Tarun Saxena** · Contributor: **Vaibhav Gautam**

</div>
