CREATE SEQUENCE ticket_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE tickets (
    id             UUID PRIMARY KEY,
    ticket_number  VARCHAR(30) NOT NULL,
    reservation_id UUID        NOT NULL REFERENCES reservations (id),
    ticket_status  VARCHAR(20) NOT NULL,
    issued_at      TIMESTAMPTZ NOT NULL,
    version        BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT uq_tickets_number UNIQUE (ticket_number),
    CONSTRAINT uq_tickets_reservation UNIQUE (reservation_id),
    CONSTRAINT ck_tickets_status CHECK (ticket_status IN ('ACTIVE', 'USED', 'CANCELLED'))
);
