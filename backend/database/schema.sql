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
