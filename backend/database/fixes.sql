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
