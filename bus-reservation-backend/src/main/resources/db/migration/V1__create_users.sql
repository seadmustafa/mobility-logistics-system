CREATE TABLE users (
    id                    UUID PRIMARY KEY,
    username              VARCHAR(50)  NOT NULL,
    email                 VARCHAR(255) NOT NULL,
    password_hash         VARCHAR(100) NOT NULL,
    first_name            VARCHAR(100) NOT NULL,
    last_name             VARCHAR(100) NOT NULL,
    status                VARCHAR(20)  NOT NULL,
    preferred_language    VARCHAR(5)   NOT NULL DEFAULT 'en',
    preferred_theme       VARCHAR(10)  NOT NULL DEFAULT 'SYSTEM',
    failed_login_attempts INT          NOT NULL DEFAULT 0,
    locked_until          TIMESTAMPTZ,
    last_login_at         TIMESTAMPTZ,
    version               BIGINT       NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ  NOT NULL,
    updated_at            TIMESTAMPTZ  NOT NULL,
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'LOCKED')),
    CONSTRAINT ck_users_language CHECK (preferred_language IN ('sq', 'en', 'it', 'fr')),
    CONSTRAINT ck_users_theme CHECK (preferred_theme IN ('LIGHT', 'DARK', 'SYSTEM'))
);

-- Case-insensitive uniqueness for login identifiers
CREATE UNIQUE INDEX uq_users_username ON users (LOWER(username));
CREATE UNIQUE INDEX uq_users_email ON users (LOWER(email));
