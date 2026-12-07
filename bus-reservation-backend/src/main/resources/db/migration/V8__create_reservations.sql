CREATE SEQUENCE reservation_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE reservations (
    id                 UUID PRIMARY KEY,
    reservation_number VARCHAR(30)    NOT NULL,
    user_id            UUID REFERENCES users (id),
    journey_id         UUID           NOT NULL REFERENCES journeys (id),
    status             VARCHAR(20)    NOT NULL,
    total_amount       NUMERIC(12, 2) NOT NULL,
    currency           VARCHAR(3)     NOT NULL,
    created_by         UUID           NOT NULL REFERENCES users (id),
    cancelled_at       TIMESTAMPTZ,
    version            BIGINT         NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ    NOT NULL,
    updated_at         TIMESTAMPTZ    NOT NULL,
    CONSTRAINT uq_reservations_number UNIQUE (reservation_number),
    CONSTRAINT ck_reservations_status CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW')),
    CONSTRAINT ck_reservations_amount CHECK (total_amount >= 0)
);

CREATE INDEX idx_reservations_user_id ON reservations (user_id);
CREATE INDEX idx_reservations_journey_id ON reservations (journey_id);
CREATE INDEX idx_reservations_status ON reservations (status);
CREATE INDEX idx_reservations_created_at ON reservations (created_at);

CREATE TABLE reservation_passengers (
    id             UUID PRIMARY KEY,
    reservation_id UUID         NOT NULL REFERENCES reservations (id),
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(255),
    phone          VARCHAR(30),
    date_of_birth  DATE,
    created_at     TIMESTAMPTZ  NOT NULL,
    updated_at     TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_reservation_passengers_reservation_id ON reservation_passengers (reservation_id);

CREATE TABLE reservation_seats (
    id             UUID PRIMARY KEY,
    reservation_id UUID        NOT NULL REFERENCES reservations (id),
    journey_id     UUID        NOT NULL REFERENCES journeys (id),
    seat_id        UUID        NOT NULL REFERENCES bus_seats (id),
    passenger_id   UUID        NOT NULL REFERENCES reservation_passengers (id),
    released_at    TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL
);

-- Core double-booking guard: a seat can hold at most ONE active (not released)
-- assignment per journey. Cancelling a reservation sets released_at, which frees the seat
-- while keeping the historical row for auditing.
CREATE UNIQUE INDEX uq_reservation_seats_active
    ON reservation_seats (journey_id, seat_id)
    WHERE released_at IS NULL;

CREATE INDEX idx_reservation_seats_journey_id ON reservation_seats (journey_id);
CREATE INDEX idx_reservation_seats_seat_id ON reservation_seats (seat_id);
CREATE INDEX idx_reservation_seats_reservation_id ON reservation_seats (reservation_id);
