CREATE TABLE journeys (
    id             UUID PRIMARY KEY,
    route_id       UUID           NOT NULL REFERENCES routes (id),
    bus_id         UUID           NOT NULL REFERENCES buses (id),
    store_id       UUID           NOT NULL REFERENCES stores (id),
    departure_time TIMESTAMPTZ    NOT NULL,
    arrival_time   TIMESTAMPTZ    NOT NULL,
    price          NUMERIC(10, 2) NOT NULL,
    currency       VARCHAR(3)     NOT NULL,
    status         VARCHAR(20)    NOT NULL,
    version        BIGINT         NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ    NOT NULL,
    updated_at     TIMESTAMPTZ    NOT NULL,
    CONSTRAINT ck_journeys_status CHECK (status IN ('SCHEDULED', 'BOARDING', 'DEPARTED', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT ck_journeys_times CHECK (arrival_time > departure_time),
    CONSTRAINT ck_journeys_price CHECK (price >= 0)
);

CREATE INDEX idx_journeys_departure_time ON journeys (departure_time);
CREATE INDEX idx_journeys_route_id ON journeys (route_id);
CREATE INDEX idx_journeys_store_id ON journeys (store_id);
CREATE INDEX idx_journeys_status ON journeys (status);
CREATE INDEX idx_journeys_bus_id ON journeys (bus_id);
