-- Create User Roles Enum
CREATE TYPE user_role AS ENUM ('customer', 'driver', 'admin');
CREATE TYPE booking_status AS ENUM ('Pending', 'Accepted', 'Ongoing', 'Completed', 'Cancelled');
CREATE TYPE payment_status AS ENUM ('Pending', 'Success', 'Failed');

-- 1. Users Table (Customers and Admins)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password TEXT NOT NULL, -- Hashed passwords from bcrypt
    phone VARCHAR(15),
    role user_role DEFAULT 'customer',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Drivers Table
CREATE TABLE drivers (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    license_number VARCHAR(50) UNIQUE NOT NULL,
    experience INT DEFAULT 0,
    availability BOOLEAN DEFAULT TRUE,
    rating DECIMAL(3, 2) DEFAULT 5.00,
    current_latitude DECIMAL(9, 6),
    current_longitude DECIMAL(9, 6)
);

-- 3. Vehicles Table
CREATE TABLE vehicles (
    id SERIAL PRIMARY KEY,
    driver_id INT REFERENCES drivers(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(20) NOT NULL,
    vehicle_name VARCHAR(50) NOT NULL,
    vehicle_model VARCHAR(50),
    vehicle_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_color VARCHAR(20),
    seating_capacity INT,
    insurance_number VARCHAR(50),
    insurance_expiry DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Bookings Table
CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    driver_id INT REFERENCES drivers(id) ON DELETE SET NULL,
    pickup_location TEXT NOT NULL,
    drop_location TEXT NOT NULL,
    cab_type VARCHAR(20) NOT NULL,
    distance_km DECIMAL(8, 2) NOT NULL,
    estimated_fare DECIMAL(10, 2) NOT NULL,
    pickup_latitude DECIMAL(9, 6),
    pickup_longitude DECIMAL(9, 6),
    drop_latitude DECIMAL(9, 6),
    drop_longitude DECIMAL(9, 6),
    booking_status booking_status DEFAULT 'Pending',
    booking_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ride_start_time TIMESTAMP,
    ride_end_time TIMESTAMP,
    start_otp VARCHAR(6)
);

-- 5. Payments Table
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    booking_id INT REFERENCES bookings(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(20) DEFAULT 'card', -- cash, card, wallet
    payment_status payment_status DEFAULT 'Pending',
    paid_at TIMESTAMP,
    transaction_id VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Reviews Table
CREATE TABLE reviews (
    id SERIAL PRIMARY KEY,
    booking_id INT REFERENCES bookings(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    driver_id INT REFERENCES drivers(id) ON DELETE CASCADE,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Notifications Table
CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_driver ON bookings(driver_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(booking_status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_booking ON reviews(booking_id);

-- Ek baar chalao; purana data delete nahi hota
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname='payment_status') THEN
    ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'Refunded';
    ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'RefundPending';
  END IF;
END $$;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancel_reason VARCHAR(200);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS share_token VARCHAR(64);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS promo_code VARCHAR(20);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS discount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS surge DECIMAL(3,2) DEFAULT 1;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_payment_id VARCHAR(100);
-- purane drivers verified rahenge, naye ko approval chahiye
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT TRUE;
ALTER TABLE drivers ALTER COLUMN verified SET DEFAULT FALSE;
CREATE TABLE IF NOT EXISTS promos (id SERIAL PRIMARY KEY, code VARCHAR(20) UNIQUE NOT NULL, percent INT NOT NULL CHECK (percent BETWEEN 1 AND 90), max_discount INT NOT NULL CHECK (max_discount > 0), active BOOLEAN DEFAULT TRUE);
CREATE TABLE IF NOT EXISTS documents (id SERIAL PRIMARY KEY, driver_id INT REFERENCES drivers(id) ON DELETE CASCADE, kind VARCHAR(10) NOT NULL, mime VARCHAR(30) NOT NULL, data BYTEA NOT NULL, status VARCHAR(10) DEFAULT 'Pending', UNIQUE (driver_id, kind));
CREATE TABLE IF NOT EXISTS messages (id SERIAL PRIMARY KEY, booking_id INT REFERENCES bookings(id) ON DELETE CASCADE, sender_id INT REFERENCES users(id) ON DELETE CASCADE, body VARCHAR(500) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sos_alerts (id SERIAL PRIMARY KEY, booking_id INT REFERENCES bookings(id) ON DELETE CASCADE, user_id INT REFERENCES users(id) ON DELETE CASCADE, resolved BOOLEAN DEFAULT FALSE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);

-- features.sql ke baad ek baar chalao
CREATE TABLE IF NOT EXISTS password_resets (user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, token_hash VARCHAR(64) NOT NULL, expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS announcements (id SERIAL PRIMARY KEY, message VARCHAR(500) NOT NULL, target_role VARCHAR(10) NOT NULL, expires_at TIMESTAMPTZ NOT NULL, pdf BYTEA, pdf_name VARCHAR(120), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS complaints (id SERIAL PRIMARY KEY, booking_id INT REFERENCES bookings(id) ON DELETE CASCADE, user_id INT REFERENCES users(id) ON DELETE CASCADE,
  driver_id INT REFERENCES drivers(id) ON DELETE SET NULL, subject VARCHAR(100) NOT NULL, description VARCHAR(1000) NOT NULL, status VARCHAR(40) NOT NULL DEFAULT 'Pending', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS complaint_history (id SERIAL PRIMARY KEY, complaint_id INT REFERENCES complaints(id) ON DELETE CASCADE, action VARCHAR(60) NOT NULL, performed_by VARCHAR(100), remarks VARCHAR(1000), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS attendance (id SERIAL PRIMARY KEY, driver_id INT REFERENCES drivers(id) ON DELETE CASCADE, day DATE NOT NULL, check_in TIMESTAMPTZ, status VARCHAR(10) NOT NULL, photo BYTEA, mime VARCHAR(20), UNIQUE (driver_id, day));

-- Defect report ke fixes. pgAdmin Query Tool me poori file chalao (features.sql aur amc.sql ke baad).
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION bump_token_version() RETURNS trigger AS $f$
BEGIN
  IF NEW.password IS DISTINCT FROM OLD.password THEN NEW.token_version := OLD.token_version + 1; END IF;
  RETURN NEW;
END $f$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS users_token_version ON users;
CREATE TRIGGER users_token_version BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION bump_token_version();

-- emails lowercase (jahan takraav na ho)
UPDATE users u SET email = lower(trim(email)) WHERE email <> lower(trim(email))
  AND NOT EXISTS (SELECT 1 FROM users x WHERE x.id <> u.id AND lower(trim(x.email)) = lower(trim(u.email)));

-- naye driver offline; bina documents wale placeholder driver unverified
ALTER TABLE drivers ALTER COLUMN availability SET DEFAULT FALSE;
UPDATE drivers SET availability = FALSE;
UPDATE drivers d SET verified = FALSE WHERE license_number LIKE 'UPDATE-ME-%'
  AND (SELECT COUNT(*) FROM documents x WHERE x.driver_id = d.id AND x.status = 'Approved') < 2;

-- ek ride par ek hi khuli complaint
UPDATE complaints c SET status = 'Closed' WHERE status <> 'Closed'
  AND EXISTS (SELECT 1 FROM complaints x WHERE x.booking_id = c.booking_id AND x.status <> 'Closed' AND x.id < c.id);
CREATE UNIQUE INDEX IF NOT EXISTS complaints_one_open ON complaints (booking_id) WHERE status <> 'Closed';

-- cash hataya gaya: purane records settle karo
UPDATE payments p SET payment_status = 'Success', paid_at = COALESCE(p.paid_at, CURRENT_TIMESTAMP) FROM bookings b
  WHERE b.id = p.booking_id AND p.payment_method = 'cash' AND p.payment_status = 'Pending' AND b.booking_status = 'Completed';
UPDATE payments SET payment_status = 'Failed' WHERE payment_method = 'cash' AND payment_status = 'Pending';

-- fixes.sql ke baad pgAdmin me ek baar chalao
-- duplicate payment rows: sirf wo hatao jinme paisa nahi aaya
DELETE FROM payments p WHERE p.payment_status::text IN ('Pending','Failed')
  AND EXISTS (SELECT 1 FROM payments x WHERE x.booking_id = p.booking_id AND x.id <> p.id
              AND (x.payment_status::text NOT IN ('Pending','Failed') OR x.id > p.id));
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS payments_one_per_booking ON payments (booking_id);
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'Kisi booking par do paid payments hain, unhe Razorpay dashboard me check karo';
END $$;
-- ek ride par ek user ka ek hi khula SOS
UPDATE sos_alerts s SET resolved = TRUE WHERE NOT resolved
  AND EXISTS (SELECT 1 FROM sos_alerts x WHERE x.booking_id = s.booking_id AND x.user_id = s.user_id AND NOT x.resolved AND x.id > s.id);
CREATE UNIQUE INDEX IF NOT EXISTS sos_one_open ON sos_alerts (booking_id, user_id) WHERE NOT resolved;
-- purani gaadiyan approved, nayi ko admin approval chahiye
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS approved BOOLEAN DEFAULT TRUE;
ALTER TABLE vehicles ALTER COLUMN approved SET DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS contact_messages (id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL, phone VARCHAR(15) NOT NULL, kind VARCHAR(10) NOT NULL, comment VARCHAR(1000) NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
