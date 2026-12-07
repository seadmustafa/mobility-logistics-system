CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY,
    user_id     UUID,
    action      VARCHAR(50)  NOT NULL,
    entity_type VARCHAR(50),
    entity_id   VARCHAR(64),
    old_value   JSONB,
    new_value   JSONB,
    ip_address  VARCHAR(45),
    user_agent  VARCHAR(512),
    created_at  TIMESTAMPTZ  NOT NULL
);

-- user_id is intentionally not a foreign key: failed logins may have no user,
-- and audit records must survive any future user data clean-up.
CREATE INDEX idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at);
CREATE INDEX idx_audit_logs_action ON audit_logs (action);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
