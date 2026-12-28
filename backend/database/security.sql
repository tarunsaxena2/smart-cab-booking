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
