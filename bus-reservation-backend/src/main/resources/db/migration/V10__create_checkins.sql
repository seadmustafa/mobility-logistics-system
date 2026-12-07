CREATE TABLE check_ins (
    id            UUID PRIMARY KEY,
    ticket_id     UUID        NOT NULL REFERENCES tickets (id),
    checked_in_by UUID        NOT NULL REFERENCES users (id),
    checked_in_at TIMESTAMPTZ NOT NULL,
    status        VARCHAR(20) NOT NULL,
    CONSTRAINT ck_check_ins_status CHECK (status IN ('CHECKED_IN', 'CANCELLED'))
);

-- A ticket can only be checked in once (unless the check-in is cancelled).
CREATE UNIQUE INDEX uq_check_ins_active_ticket ON check_ins (ticket_id) WHERE status = 'CHECKED_IN';
