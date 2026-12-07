CREATE TABLE routes (
    id          UUID PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL,
    name        VARCHAR(150) NOT NULL,
    origin      VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    status      VARCHAR(20)  NOT NULL,
    version     BIGINT       NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ck_routes_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT ck_routes_origin_destination CHECK (LOWER(origin) <> LOWER(destination))
);

CREATE UNIQUE INDEX uq_routes_code ON routes (UPPER(code));

CREATE TABLE route_stops (
    id                       UUID PRIMARY KEY,
    route_id                 UUID         NOT NULL REFERENCES routes (id),
    stop_name                VARCHAR(150) NOT NULL,
    city                     VARCHAR(100) NOT NULL,
    country                  VARCHAR(2)   NOT NULL,
    sequence_number          INT          NOT NULL,
    arrival_offset_minutes   INT,
    departure_offset_minutes INT,
    version                  BIGINT       NOT NULL DEFAULT 0,
    created_at               TIMESTAMPTZ  NOT NULL,
    updated_at               TIMESTAMPTZ  NOT NULL,
    CONSTRAINT uq_route_stops_sequence UNIQUE (route_id, sequence_number),
    CONSTRAINT ck_route_stops_sequence CHECK (sequence_number > 0),
    CONSTRAINT ck_route_stops_offsets CHECK (
        (arrival_offset_minutes IS NULL OR arrival_offset_minutes >= 0)
        AND (departure_offset_minutes IS NULL OR departure_offset_minutes >= 0)
        AND (arrival_offset_minutes IS NULL OR departure_offset_minutes IS NULL
             OR departure_offset_minutes >= arrival_offset_minutes))
);

CREATE INDEX idx_route_stops_city ON route_stops (LOWER(city));
