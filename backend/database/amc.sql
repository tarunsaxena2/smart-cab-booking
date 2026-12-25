-- features.sql ke baad ek baar chalao
CREATE TABLE IF NOT EXISTS password_resets (user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, token_hash VARCHAR(64) NOT NULL, expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS announcements (id SERIAL PRIMARY KEY, message VARCHAR(500) NOT NULL, target_role VARCHAR(10) NOT NULL, expires_at TIMESTAMPTZ NOT NULL, pdf BYTEA, pdf_name VARCHAR(120), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS complaints (id SERIAL PRIMARY KEY, booking_id INT REFERENCES bookings(id) ON DELETE CASCADE, user_id INT REFERENCES users(id) ON DELETE CASCADE,
  driver_id INT REFERENCES drivers(id) ON DELETE SET NULL, subject VARCHAR(100) NOT NULL, description VARCHAR(1000) NOT NULL, status VARCHAR(40) NOT NULL DEFAULT 'Pending', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS complaint_history (id SERIAL PRIMARY KEY, complaint_id INT REFERENCES complaints(id) ON DELETE CASCADE, action VARCHAR(60) NOT NULL, performed_by VARCHAR(100), remarks VARCHAR(1000), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS attendance (id SERIAL PRIMARY KEY, driver_id INT REFERENCES drivers(id) ON DELETE CASCADE, day DATE NOT NULL, check_in TIMESTAMPTZ, status VARCHAR(10) NOT NULL, photo BYTEA, mime VARCHAR(20), UNIQUE (driver_id, day));
