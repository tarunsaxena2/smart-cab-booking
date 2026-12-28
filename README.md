<div align="center">

<img src="docs/banner.svg" alt="Smart Cab Booking" width="100%"/>

![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-0F766E?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-241247?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay_Test-FFC933?style=for-the-badge&logo=razorpay&logoColor=241247)

**[Features](#features)** &nbsp;|&nbsp; **[Screenshots](#screenshots)** &nbsp;|&nbsp; **[Quick start](#quick-start)** &nbsp;|&nbsp; **[API](#main-api-endpoints)** &nbsp;|&nbsp; **[Team](#team)**

</div>

---

## Table of contents

1. [Abstract](#abstract)
2. [Objectives](#objectives)
3. [Features](#features)
4. [How it works](#how-it-works)
5. [Screenshots](#screenshots)
6. [Tech stack](#tech-stack)
7. [Quick start](#quick-start)
8. [Testing](#testing)
9. [Limitations](#current-limitations)
10. [Future scope](#future-scope)
11. [References](#references)
12. [Team](#team)

---

## Abstract

> [!NOTE]
> A college project demonstrating a complete ride lifecycle: booking, verification, tracking, payment and support.

Smart Cab Booking is a web application that connects customers, drivers and administrators on a single platform. Customers book rides with a server-calculated fare and track the driver on a map. Drivers accept nearby requests and start each ride with a one-time password. Administrators manage accounts, verification, complaints and reports. The system is built with React, Node.js, Express, PostgreSQL and Socket.IO.

## Objectives

- Provide transparent, server-side fare calculation.
- Offer live ride status and location tracking.
- Improve passenger safety through OTP verification, SOS alerts and ride sharing.
- Give each user role a dedicated dashboard.
- Handle complaints through a traceable workflow.

## Features

<table>
<tr>
<td width="33%" valign="top">

<div align="center">

![Customer](https://img.shields.io/badge/Customer-0F766E?style=for-the-badge)

</div>

- Map pickup and drop
- Scheduled rides
- Promo codes
- Razorpay payment (test)
- Cancel with refund
- PDF receipt

</td>
<td width="33%" valign="top">

<div align="center">

![Driver](https://img.shields.io/badge/Driver-D97706?style=for-the-badge)

</div>

- Online / offline
- Nearby ride requests
- OTP ride start
- Earnings and reviews
- Selfie attendance
- License and RC upload

</td>
<td width="33%" valign="top">

<div align="center">

![Admin](https://img.shields.io/badge/Admin-6D28D9?style=for-the-badge)

</div>

- Stats and charts
- Manage admins and drivers
- Driver verification
- Block / unblock
- Promo management
- Announcements

</td>
</tr>
</table>

### Shared

| Feature | What it does |
|---|---|
| SOS | Alerts the admin during an active ride |
| Share ride | Live tracking link for family |
| Chat | Customer and driver talk during a ride |
| Complaints | Assign, resolve, verify, close or reopen |
| Demand fare | Fare rises when demand is high |
| Forgot password | Reset link by email |

## How it works

### Customer journey
1. **Sign up and log in.** Only customers can register publicly.
2. **Choose pickup and drop** by searching an address or using the current location.
3. **Pick a cab** (Mini, Sedan or SUV), apply a promo code, or schedule for 15 minutes to 7 days ahead.
4. **Confirm and pay** with Razorpay test checkout.
5. **Track the ride**, chat with the driver and share the OTP to start.
6. **Rate the ride** and download the PDF receipt.

### Driver journey
1. Log in with an account created by an admin.
2. Upload license and RC if verification is pending.
3. Go **Online** and allow location access.
4. **Accept** a nearby request, enter the customer's **OTP**, then **Complete** the ride.
5. Check earnings, reviews, assigned complaints and attendance.

### Admin journey
1. View totals and 7-day ride and revenue charts.
2. Search users, drivers, bookings, payments and reviews.
3. Create and edit admin or driver accounts.
4. Approve documents, manage promo codes and resolve SOS alerts.
5. Assign and close complaints, review attendance and publish announcements.

---

## Fare calculation

| Cab | Rate per km after 2 km |
|---|---|
| Mini | ₹12 |
| Sedan | ₹15 |
| SUV | ₹20 |

```text
fare = (50 + max(0, distance - 2) × rate) × demand multiplier - promo discount
```

The base fare is ₹50. The demand multiplier is **1x, 1.25x or 1.5x**, based on waiting requests compared with online drivers. Scheduled rides have no demand multiplier.

## Business rules

- A customer can have only one active ride, and so can a driver.
- A ride can be cancelled only while Pending or Accepted, and a reason is required.
- Requests go to drivers within 10 km. After 3 minutes of waiting, all online drivers can see them.
- A promo code works once per customer.
- Attendance is open from 09:30 to 18:00 IST. Missing drivers are marked Absent while the server is running.

---

## Screenshots

<table>
<tr>
<td align="center" width="50%"><img src="docs/screenshots/01-landing.png" alt="Landing page"/><br/><sub><b>Landing page</b></sub></td>
<td align="center" width="50%"><img src="docs/screenshots/02-login.png" alt="Login"/><br/><sub><b>Login</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/screenshots/04-booking.png" alt="Book a ride"/><br/><sub><b>Book a ride</b></sub></td>
<td align="center" width="50%"><img src="docs/screenshots/05-checkout.png" alt="Checkout"/><br/><sub><b>Checkout</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/screenshots/06-driver-request.png" alt="Driver request"/><br/><sub><b>Driver request</b></sub></td>
<td align="center" width="50%"><img src="docs/screenshots/07-driver-otp.png" alt="OTP start"/><br/><sub><b>OTP start</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/screenshots/03-review.png" alt="Ride review"/><br/><sub><b>Ride review</b></sub></td>
<td align="center" width="50%"><img src="docs/screenshots/08-admin.png" alt="Admin dashboard"/><br/><sub><b>Admin dashboard</b></sub></td>
</tr>
</table>

[Demo video](docs/demo/demo.webm) • [Presentation](docs/Smart_Cab_Presentation.pptx)

## Flows

**Ride**

```mermaid
flowchart LR
  A([Pending]) --> B([Accepted]) -->|OTP| C([Ongoing]) --> D([Completed])
  A --> X([Cancelled])
  B --> X
  classDef wait fill:#fef3c7,stroke:#d97706,color:#241247
  classDef live fill:#ccfbf1,stroke:#0f766e,color:#241247
  classDef done fill:#dcfce7,stroke:#15803d,color:#241247
  classDef stop fill:#fee2e2,stroke:#b91c1c,color:#241247
  class A wait
  class B,C live
  class D done
  class X stop
```

**Complaint**

```mermaid
flowchart LR
  P([Pending]) --> A([Assigned]) --> I([In Progress]) --> W([User Verification])
  W -->|Yes| R([Resolved]) --> C([Closed])
  W -->|No| O([Reopened]) --> A
```

## Architecture

```mermaid
flowchart LR
  UI[React] <-->|REST + Socket.IO| API[Express]
  API --> DB[(PostgreSQL)]
  API --> OSRM[OSRM]
  API --> RZP[Razorpay]
  UI --> OSM[OpenStreetMap]
```

## Tech stack

| Layer | Technology | Used for |
|---|---|---|
| Frontend | React, Vite, Tailwind CSS | User interface |
| Animation and charts | Framer Motion, Recharts | Landing page and admin graphs |
| Maps | Leaflet, OpenStreetMap, OSRM | Map, address search and route |
| Backend | Node.js, Express | REST API |
| Realtime | Socket.IO | Status, location and chat |
| Database | PostgreSQL | Data storage |
| Auth | JWT, bcrypt | Login and password hashing |
| Payments | Razorpay (test mode) | Online checkout and refunds |
| Files and mail | PDFKit, Nodemailer | Receipts and reset emails |

## Database

<details>
<summary><b>View database tables</b></summary>
<br/>

| Table | Stores |
|---|---|
| `users` | Accounts and roles |
| `drivers`, `vehicles`, `documents` | Driver profile, cab and uploads |
| `bookings`, `payments`, `reviews` | Ride lifecycle and money |
| `messages`, `sos_alerts`, `notifications` | Chat, safety and alerts |
| `complaints`, `complaint_history` | Support tickets |
| `attendance`, `announcements`, `promos`, `password_resets` | Operations |

</details>

<p align="right"><a href="#table-of-contents">Back to top</a></p>

---

## Quick start

**Requirements:** Node.js 18+ and PostgreSQL.

```bash
git clone https://github.com/tarunsaxena2/smart-cab-booking.git
cd smart-cab-booking
createdb -U postgres smart_cab_booking
psql -U postgres -d smart_cab_booking -f backend/database/schema.sql
```

> Existing database? Run `week3.sql`, `week4.sql`, `features.sql`, `amc.sql` and `fixes.sql` and `security.sql` from `backend/database` instead of `schema.sql`.

Copy `backend/.env.example` to `backend/.env` and fill in your values.

```bash
# Terminal 1
cd backend
npm install
npm run dev

# Terminal 2
cd client
npm install
npm run dev
```

Open **http://localhost:5173**

### Admin and driver accounts

Public signup creates customers only. Copy `backend/staff.example.json` to `backend/staff.json`, add your accounts, then run:

```bash
cd backend
node scripts/seedStaff.js
```

After that, admins manage accounts from the **Accounts** page.

## Environment variables

<details>
<summary><b>View environment variables</b></summary>
<br/>

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Local database |
| `DATABASE_URL`, `DB_SSL` | Hosted database |
| `JWT_SECRET` | Signs login tokens. Use a long random value |
| `PORT`, `CLIENT_URL` | Server port and allowed frontend |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Test keys only |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` | Password reset emails |
| `ATTENDANCE_START`, `ATTENDANCE_END` | Attendance window |
| `MATCH_KM` | Driver matching radius |
| `VITE_API_URL` (client) | Backend address ending in `/api` |

</details>

<p align="right"><a href="#table-of-contents">Back to top</a></p>

## Main API endpoints

<details>
<summary><b>View API endpoints</b></summary>
<br/>

Base URL: `http://localhost:5000/api`

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/password/forgot`, `/password/reset` |
| Booking | `POST /bookings/estimate`, `/bookings` • `PUT /bookings/:id/accept`, `start`, `complete`, `cancel` |
| Payment | `POST /payments/order`, `/payments/verify`, `/payments/webhook` |
| Ride tools | `/rides/:id/sos`, `share`, `messages`, `receipt` |
| Driver | `/drivers/profile`, `availability`, `location`, `earnings`, `documents` |
| Support | `/complaints`, `/attendance`, `/announcements` |
| Admin | `/admin/dashboard`, `/admin/staff`, `/admin/extras` |

Every response has the shape:

```json
{ "success": true, "message": "OK", "data": {} }
```

</details>

<p align="right"><a href="#table-of-contents">Back to top</a></p>

---

## Security

- JWT with role and ownership checks
- Helmet, rate limits and input validation
- Fare and payment amount decided by the server
- Razorpay signature verification
- Hashed passwords and reset tokens
- `.env` and `staff.json` are never committed

## Project structure

```text
smart-cab-booking/
├── backend/    API, database, scripts
├── client/     React app
├── docs/       API contract, ER diagram, demo
└── frontend/   Old HTML pages (retired)
```

## Troubleshooting

<details>
<summary><b>View common problems and fixes</b></summary>
<br/>

| Problem | Fix |
|---|---|
| `psql` is not recognized | Add the PostgreSQL `bin` folder to PATH |
| `Could not read package.json` | Run the command inside `backend` or `client` |
| Password authentication failed | Check `DB_PASSWORD` in `.env` |
| Column or table does not exist | Run the SQL files listed in Quick start |
| Driver sees no requests | Go Online, get verified and allow location |
| Too many login attempts | Wait 15 minutes |
| No reset email | Set SMTP values, or use the link shown in the server console |

</details>

<p align="right"><a href="#table-of-contents">Back to top</a></p>

## Testing

Core flows (booking, OTP ride lifecycle, payment verification and refund, complaints, attendance, password reset and account management) were checked with scripted end-to-end runs during development. Map routing and Razorpay were simulated in those runs. Backend defect tests are in `backend/tests`.

## Running the tests

```bash
createdb -U postgres cab_test
cd backend
TEST_DB_NAME=cab_test npm test
```

The test database is wiped on every run. On Windows CMD use `set TEST_DB_NAME=cab_test` before `npm test`.

## Current limitations

> [!IMPORTANT]
> This project is intended for learning and demonstration.

- Not deployed publicly yet.
- Payments and refunds are for Razorpay test mode.
- SOS alerts only the admin, not the police or family.
- Public OSRM and OpenStreetMap services are meant for light use.

## Future scope

- Public deployment with a managed database.
- Wider automated tests with continuous integration.
- Payment gateway live mode after compliance checks.
- A mobile application.
- Hindi and English language support.

## References

- [React](https://react.dev) and [Vite](https://vite.dev)
- [Express](https://expressjs.com) and [Socket.IO](https://socket.io/docs)
- [PostgreSQL documentation](https://www.postgresql.org/docs/)
- [Razorpay documentation](https://razorpay.com/docs/)
- [Leaflet](https://leafletjs.com), [OpenStreetMap](https://www.openstreetmap.org) and [OSRM](https://project-osrm.org)

## Documentation

[API contract](docs/API_CONTRACT.md) • [ER diagram](docs/ER_DIAGRAM.md) • [Postman collection](docs/postman_collection.json)

## Team

<div align="center">

| **Tarun Saxena** | **Vaibhav Gautam** |
|:---:|:---:|

</div>
