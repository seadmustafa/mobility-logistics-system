-- Payment of a confirmed reservation and its fiscal receipt (Albania, Law No. 87/2019 "On invoices and the
-- circulation monitoring system", Instruction No. 16/2020).
--
-- A receipt is written once, when staff record the payment (on board or at the office). It holds every
-- element the printed invoice needs: seller NIPT, business unit, cash register (TCR), operator and software
-- codes, the yearly sequential number "<ord>/<year>/<TCR>", amounts and VAT, payment method, NSLF (IIC,
-- computed by us with the fiscal certificate) and NIVF (FIC, returned by the tax administration's CIS).
-- Receipts are never deleted or changed except to add the NIVF once the CIS answers.
CREATE TABLE fiscal_receipts (
    id                 UUID PRIMARY KEY,
    reservation_id     UUID           NOT NULL REFERENCES reservations (id),
    receipt_number     VARCHAR(60)    NOT NULL,
    ord_number         INT            NOT NULL,
    receipt_year       INT            NOT NULL,
    issued_at          TIMESTAMPTZ    NOT NULL,
    seller_nuis        VARCHAR(20)    NOT NULL,
    seller_name        VARCHAR(150)   NOT NULL,
    seller_address     VARCHAR(255)   NOT NULL,
    business_unit_code VARCHAR(20)    NOT NULL,
    tcr_code           VARCHAR(20)    NOT NULL,
    software_code      VARCHAR(20)    NOT NULL,
    operator_code      VARCHAR(20)    NOT NULL,
    payment_method     VARCHAR(10)    NOT NULL,
    currency           VARCHAR(3)     NOT NULL,
    exchange_rate      NUMERIC(12, 4),
    net_amount         NUMERIC(10, 2) NOT NULL,
    vat_rate           NUMERIC(5, 2)  NOT NULL,
    vat_amount         NUMERIC(10, 2) NOT NULL,
    total_amount       NUMERIC(10, 2) NOT NULL,
    vat_exemption      VARCHAR(200),
    iic                VARCHAR(32),
    iic_signature      TEXT,
    fic                VARCHAR(64),
    fiscal_status      VARCHAR(20)    NOT NULL,
    paid_by            UUID REFERENCES users (id),
    version            BIGINT         NOT NULL DEFAULT 0,
    CONSTRAINT uq_fiscal_receipts_reservation UNIQUE (reservation_id),
    CONSTRAINT uq_fiscal_receipts_number UNIQUE (receipt_number),
    CONSTRAINT ck_fiscal_receipts_method CHECK (payment_method IN ('CASH', 'CARD')),
    CONSTRAINT ck_fiscal_receipts_status CHECK (fiscal_status IN ('NOT_FISCALIZED', 'PENDING', 'FISCALIZED')),
    CONSTRAINT ck_fiscal_receipts_amounts CHECK (total_amount >= 0 AND net_amount + vat_amount = total_amount)
);

CREATE INDEX idx_fiscal_receipts_issued_at ON fiscal_receipts (issued_at);
CREATE INDEX idx_fiscal_receipts_pending ON fiscal_receipts (issued_at) WHERE fiscal_status = 'PENDING';

-- Gap-free numbering per year and cash register, as the instruction requires.
CREATE TABLE fiscal_counters (
    receipt_year INT         NOT NULL,
    tcr_code     VARCHAR(20) NOT NULL,
    last_number  INT         NOT NULL,
    PRIMARY KEY (receipt_year, tcr_code)
);

INSERT INTO permissions (name) VALUES ('PAYMENT_RECORD');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name = 'PAYMENT_RECORD'
WHERE r.name IN ('ADMIN', 'STORE_MANAGER');
