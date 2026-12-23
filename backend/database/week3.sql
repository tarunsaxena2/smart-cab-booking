-- Purane database par ek baar chalao (data delete nahi hota)
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS start_otp VARCHAR(6);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS ride_start_time TIMESTAMP;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS current_latitude DECIMAL(9,6);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS current_longitude DECIMAL(9,6);
-- Purani Accepted rides me OTP nahi tha
UPDATE bookings SET start_otp = (1000 + floor(random()*9000))::int::text WHERE booking_status='Accepted' AND start_otp IS NULL;
