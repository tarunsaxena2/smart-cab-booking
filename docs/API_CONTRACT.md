# API Contract

Base URL: `http://localhost:5000/api`. Protected APIs: `Authorization: Bearer <token>`.

## Response format (target)
```json
{ "success": true, "message": "...", "data": {} }
```
Abhi code `data` ki jagah alag keys bhejta hai (neeche "Response key"). Badalte waqt backend aur frontend saath me badlo.

## Auth

| Method | URL | Request body | Response key | Role |
|---|---|---|---|---|
| POST | /auth/register | name, email, phone, password, role | user | Public |
| POST | /auth/login | email, password | token, user | Public |
| GET | /auth/profile | - | user | Logged in |

## Driver

| Method | URL | Request body | Response key | Role |
|---|---|---|---|---|
| POST | /drivers/register | licenseNumber, experience | driver | Driver |
| GET | /drivers/profile | - | driver | Driver |
| PUT | /drivers/profile | licenseNumber, experience | driver | Driver |
| PUT | /drivers/availability | availability | driver | Driver |
| GET | /drivers/dashboard | - | dashboard | Driver |

## Booking

| Method | URL | Request body | Response key | Role |
|---|---|---|---|---|
| POST | /bookings | pickupLocation, dropLocation, cabType, distanceKm, estimatedFare | booking | Customer |
| GET | /bookings/my | - | bookings | Customer |
| GET | /bookings/requests | - | rideRequests | Driver |
| GET | /bookings/driver/my | - | rides | Driver |
| PUT | /bookings/:bookingId/accept | - | booking | Driver |
| PUT | /bookings/:bookingId/complete | - | booking | Driver |

## Payment, Review, Notification

| Method | URL | Request body | Response key | Role |
|---|---|---|---|---|
| GET | /payments/:bookingId | - | payments | Logged in |
| POST | /reviews | bookingId, driverId, rating, comment | review | Customer |
| GET | /reviews/driver/:driverId | - | reviews | Public |
| POST | /notifications | userId, title, message | notification | Logged in |
| GET | /notifications/my | - | notifications | Logged in |
| PUT | /notifications/:id/read | - | notification | Logged in |

## Admin

| Method | URL | Request body | Response key | Role |
|---|---|---|---|---|
| GET | /admin/dashboard | - | dashboard | Admin |
| GET | /admin/users | - | users | Admin |
| GET | /admin/drivers | - | drivers | Admin |
| GET | /admin/bookings | - | bookings | Admin |
| GET | /admin/payments | - | payments | Admin |

## Week 2-4 me jude
| Method | URL | Role |
|---|---|---|
|POST|/bookings/estimate|Customer|
|GET|/bookings/stats, /bookings/:id|Logged in|
|PUT|/bookings/:id/cancel|Customer|
|PUT|/bookings/:id/start {otp}|Driver|
|PUT|/auth/profile, /auth/password|Logged in|
|PUT|/drivers/location|Driver|
|GET|/drivers/earnings|Driver|
|GET/POST|/vehicles|Driver|
|GET|/notifications/unread-count|Logged in|
|POST|/payments/order, /payments/verify, /payments/webhook|Customer|
|GET|/admin/reviews|Admin|
|PUT|/admin/users/:userId/block|Admin|
|GET|/fare?km=|Public|

## Status flow
Pending -> Accepted -> (OTP) Ongoing -> Completed. Pending/Accepted -> Cancelled.
