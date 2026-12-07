-- Public (anonymous) bookings from the website.
--
-- A visitor booking is a PENDING reservation that holds its seats until expires_at. Staff confirm it
-- (CONFIRMED, ticket issued) after the customer confirms on WhatsApp; otherwise a scheduled job moves it
-- to EXPIRED and releases the seats. Staff and customer-account reservations keep working as before.

-- 1. Website bookings have no authenticated creator.
ALTER TABLE reservations ALTER COLUMN created_by DROP NOT NULL;

-- 2. Where the reservation came from. Existing rows: a reservation created by its own owner came from a
--    customer account, everything else was created by staff.
ALTER TABLE reservations ADD COLUMN source VARCHAR(10);
UPDATE reservations SET source = CASE WHEN user_id IS NOT NULL AND user_id = created_by THEN 'CUSTOMER'
                                      ELSE 'STAFF' END;
ALTER TABLE reservations ALTER COLUMN source SET NOT NULL;
ALTER TABLE reservations ADD CONSTRAINT ck_reservations_source CHECK (source IN ('WEB', 'CUSTOMER', 'STAFF'));
ALTER TABLE reservations ADD CONSTRAINT ck_reservations_creator
    CHECK (source = 'WEB' OR created_by IS NOT NULL);

-- 3. Hold lifecycle.
ALTER TABLE reservations ADD COLUMN expires_at TIMESTAMPTZ;
ALTER TABLE reservations ADD COLUMN confirmed_at TIMESTAMPTZ;
ALTER TABLE reservations ADD COLUMN confirmed_by UUID REFERENCES users (id);

ALTER TABLE reservations DROP CONSTRAINT ck_reservations_status;
ALTER TABLE reservations ADD CONSTRAINT ck_reservations_status
    CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'COMPLETED', 'NO_SHOW'));
ALTER TABLE reservations ADD CONSTRAINT ck_reservations_pending_expiry
    CHECK (status <> 'PENDING' OR expires_at IS NOT NULL);

-- 4. Contact of the person who booked (website bookings). Phone is stored normalized (+<digits>).
ALTER TABLE reservations ADD COLUMN contact_name  VARCHAR(200);
ALTER TABLE reservations ADD COLUMN contact_phone VARCHAR(20);
ALTER TABLE reservations ADD COLUMN contact_email VARCHAR(255);
ALTER TABLE reservations ADD COLUMN notes         VARCHAR(500);
ALTER TABLE reservations ADD CONSTRAINT ck_reservations_web_contact
    CHECK (source <> 'WEB' OR (contact_name IS NOT NULL AND contact_phone IS NOT NULL));

-- 5. Where the passengers get on and off (informational; seats are held for the whole journey).
ALTER TABLE reservations ADD COLUMN boarding_stop_id UUID REFERENCES route_stops (id);
ALTER TABLE reservations ADD COLUMN drop_off_stop_id UUID REFERENCES route_stops (id);

-- The expiry job scans due holds; the per-phone limit counts active holds.
CREATE INDEX idx_reservations_pending_expiry ON reservations (expires_at) WHERE status = 'PENDING';
CREATE INDEX idx_reservations_pending_phone ON reservations (contact_phone) WHERE status = 'PENDING';

-- 6. Staff permission to confirm a hold or extend it.
INSERT INTO permissions (name) VALUES ('RESERVATION_CONFIRM');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name = 'RESERVATION_CONFIRM'
WHERE r.name IN ('ADMIN', 'STORE_MANAGER');
