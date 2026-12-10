-- 1. Passengers: what the office records at the counter and prints on the ticket.
--    Each passenger can board and get off at their own stops (a family member may travel further), carries
--    their own fare (route_stops.fare, V18) and may pay for extra luggage by the kilo.
ALTER TABLE reservation_passengers
    ADD COLUMN passport_number  VARCHAR(30),
    ADD COLUMN boarding_stop_id UUID REFERENCES route_stops (id),
    ADD COLUMN drop_off_stop_id UUID REFERENCES route_stops (id),
    ADD COLUMN fare             NUMERIC(10, 2),
    ADD COLUMN extra_luggage_kg NUMERIC(6, 1)  NOT NULL DEFAULT 0,
    ADD COLUMN luggage_fee      NUMERIC(10, 2) NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_reservation_passengers_luggage CHECK (extra_luggage_kg >= 0 AND luggage_fee >= 0);

-- 2. Shipments: suitcases, parcels and cargo sent on the coaches, priced by the kilo
--    (app.pricing.cargo-rate-per-kg: Italy €1.50, France €2.00). Website requests arrive as REQUESTED;
--    the office weighs the item, accepts it, takes the payment and hands it to the driver.
CREATE SEQUENCE shipment_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE shipments (
    id                UUID PRIMARY KEY,
    shipment_number   VARCHAR(30)    NOT NULL,
    status            VARCHAR(20)    NOT NULL,
    source            VARCHAR(10)    NOT NULL,
    sender_first_name VARCHAR(100)   NOT NULL,
    sender_last_name  VARCHAR(100)   NOT NULL,
    sender_passport   VARCHAR(30),
    sender_phone      VARCHAR(30)    NOT NULL,
    receiver_name     VARCHAR(200),
    receiver_phone    VARCHAR(30),
    description       VARCHAR(500)   NOT NULL,
    weight_kg         NUMERIC(7, 1)  NOT NULL,
    origin_city       VARCHAR(100)   NOT NULL,
    destination_city  VARCHAR(100)   NOT NULL,
    line_country      VARCHAR(2)     NOT NULL,
    rate_per_kg       NUMERIC(6, 2)  NOT NULL,
    amount            NUMERIC(10, 2) NOT NULL,
    currency          VARCHAR(3)     NOT NULL,
    journey_id        UUID REFERENCES journeys (id),
    notes             VARCHAR(500),
    created_by        UUID REFERENCES users (id),
    version           BIGINT         NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ    NOT NULL,
    updated_at        TIMESTAMPTZ    NOT NULL,
    CONSTRAINT uq_shipments_number UNIQUE (shipment_number),
    CONSTRAINT ck_shipments_status CHECK (status IN ('REQUESTED', 'ACCEPTED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT ck_shipments_source CHECK (source IN ('WEB', 'STAFF')),
    CONSTRAINT ck_shipments_line CHECK (line_country IN ('IT', 'FR')),
    CONSTRAINT ck_shipments_weight CHECK (weight_kg > 0),
    CONSTRAINT ck_shipments_amount CHECK (amount >= 0 AND rate_per_kg >= 0)
);

CREATE INDEX idx_shipments_status ON shipments (status);
CREATE INDEX idx_shipments_created_at ON shipments (created_at);
CREATE INDEX idx_shipments_journey ON shipments (journey_id);

-- 3. A fiscal receipt is for a reservation or for a shipment, never both.
ALTER TABLE fiscal_receipts
    ALTER COLUMN reservation_id DROP NOT NULL,
    ADD COLUMN shipment_id UUID REFERENCES shipments (id),
    ADD CONSTRAINT uq_fiscal_receipts_shipment UNIQUE (shipment_id),
    ADD CONSTRAINT ck_fiscal_receipts_subject CHECK ((reservation_id IS NULL) <> (shipment_id IS NULL));

-- 4. Staff permission for shipments.
INSERT INTO permissions (name) VALUES ('SHIPMENT_MANAGE');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name = 'SHIPMENT_MANAGE'
WHERE r.name IN ('ADMIN', 'STORE_MANAGER');
