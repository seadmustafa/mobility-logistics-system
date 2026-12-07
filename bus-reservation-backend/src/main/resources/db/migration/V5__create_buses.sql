CREATE TABLE buses (
    id                  UUID PRIMARY KEY,
    registration_number VARCHAR(30)  NOT NULL,
    name                VARCHAR(100) NOT NULL,
    type                VARCHAR(20)  NOT NULL,
    capacity            INT          NOT NULL,
    status              VARCHAR(20)  NOT NULL,
    store_id            UUID         NOT NULL REFERENCES stores (id),
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL,
    updated_at          TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ck_buses_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'MAINTENANCE')),
    CONSTRAINT ck_buses_capacity CHECK (capacity > 0)
);

CREATE UNIQUE INDEX uq_buses_registration_number ON buses (UPPER(registration_number));
CREATE INDEX idx_buses_store_id ON buses (store_id);

CREATE TABLE bus_seats (
    id            UUID PRIMARY KEY,
    bus_id        UUID        NOT NULL REFERENCES buses (id),
    seat_number   VARCHAR(10) NOT NULL,
    row_number    INT         NOT NULL,
    column_number INT         NOT NULL,
    position      VARCHAR(10) NOT NULL,
    status        VARCHAR(20) NOT NULL,
    version       BIGINT      NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL,
    updated_at    TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_bus_seats_number UNIQUE (bus_id, seat_number),
    CONSTRAINT uq_bus_seats_coordinates UNIQUE (bus_id, row_number, column_number),
    CONSTRAINT ck_bus_seats_position CHECK (position IN ('WINDOW', 'AISLE', 'MIDDLE')),
    CONSTRAINT ck_bus_seats_status CHECK (status IN ('ACTIVE', 'BLOCKED')),
    CONSTRAINT ck_bus_seats_coordinates CHECK (row_number > 0 AND column_number > 0)
);
