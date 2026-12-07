CREATE TABLE stores (
    id         UUID PRIMARY KEY,
    code       VARCHAR(20)  NOT NULL,
    name       VARCHAR(150) NOT NULL,
    address    VARCHAR(255),
    city       VARCHAR(100) NOT NULL,
    country    VARCHAR(2)   NOT NULL,
    timezone   VARCHAR(50)  NOT NULL,
    status     VARCHAR(20)  NOT NULL,
    version    BIGINT       NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ck_stores_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE UNIQUE INDEX uq_stores_code ON stores (UPPER(code));

CREATE TABLE store_users (
    store_id UUID NOT NULL REFERENCES stores (id),
    user_id  UUID NOT NULL REFERENCES users (id),
    PRIMARY KEY (store_id, user_id)
);

CREATE INDEX idx_store_users_user_id ON store_users (user_id);
