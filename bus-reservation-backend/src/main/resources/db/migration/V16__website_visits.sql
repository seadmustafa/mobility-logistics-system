-- Website visitor statistics.
--
-- One row per page view of the public website. Privacy by design (Albanian Law No. 124/2024 on personal
-- data protection, aligned with the GDPR): no cookies, no raw IP addresses. The IP is stored anonymized
-- (IPv4 last octet / IPv6 last 80 bits zeroed) and visitors are counted with a hash that is salted per day,
-- so the same person cannot be followed from one day to the next. Rows are deleted after the retention
-- period (app.analytics.retention, default 400 days).
CREATE TABLE page_views (
    id            BIGSERIAL PRIMARY KEY,
    viewed_at     TIMESTAMPTZ  NOT NULL,
    view_date     DATE         NOT NULL,
    visitor_hash  CHAR(64)     NOT NULL,
    ip_anonymized VARCHAR(45),
    country       CHAR(2),
    path          VARCHAR(200) NOT NULL,
    referrer_host VARCHAR(255),
    device        VARCHAR(10)  NOT NULL,
    CONSTRAINT ck_page_views_device CHECK (device IN ('MOBILE', 'TABLET', 'DESKTOP'))
);

CREATE INDEX idx_page_views_date_visitor ON page_views (view_date, visitor_hash);
CREATE INDEX idx_page_views_viewed_at ON page_views (viewed_at);

-- IP address → country, loaded from the free DB-IP "IP to Country Lite" CSV (CC BY 4.0) when
-- app.analytics.geoip-csv points at it. Empty table = country comes only from a trusted proxy header.
CREATE TABLE ip_country_ranges (
    ip_from INET    NOT NULL PRIMARY KEY,
    ip_to   INET    NOT NULL,
    country CHAR(2) NOT NULL
);

CREATE TABLE geoip_imports (
    file_sha256 CHAR(64)    PRIMARY KEY,
    file_name   VARCHAR(255) NOT NULL,
    row_count   INT          NOT NULL,
    imported_at TIMESTAMPTZ  NOT NULL
);
