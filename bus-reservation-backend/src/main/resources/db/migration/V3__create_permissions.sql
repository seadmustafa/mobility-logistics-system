CREATE TABLE permissions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(64)  NOT NULL,
    description VARCHAR(255),
    CONSTRAINT uq_permissions_name UNIQUE (name)
);

CREATE TABLE role_permissions (
    role_id       UUID NOT NULL REFERENCES roles (id),
    permission_id UUID NOT NULL REFERENCES permissions (id),
    PRIMARY KEY (role_id, permission_id)
);

INSERT INTO permissions (name) VALUES
    ('USER_VIEW_SELF'), ('USER_UPDATE_SELF'), ('USER_MANAGE'),
    ('STORE_VIEW'), ('STORE_MANAGE'),
    ('BUS_VIEW'), ('BUS_MANAGE'),
    ('ROUTE_VIEW'), ('ROUTE_MANAGE'),
    ('JOURNEY_VIEW'), ('JOURNEY_CREATE'), ('JOURNEY_UPDATE'), ('JOURNEY_CANCEL'),
    ('RESERVATION_CREATE'), ('RESERVATION_VIEW_SELF'), ('RESERVATION_VIEW'),
    ('RESERVATION_CANCEL_SELF'), ('RESERVATION_CANCEL'),
    ('CHECKIN_VIEW'), ('CHECKIN_EXECUTE'),
    ('REPORT_VIEW'), ('AUDIT_VIEW'), ('SYSTEM_MANAGE');

-- ADMIN: everything
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.name = 'ADMIN';

-- STORE_MANAGER: operational permissions, always scoped to assigned stores in code
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name IN (
    'USER_VIEW_SELF', 'USER_UPDATE_SELF',
    'STORE_VIEW', 'BUS_VIEW', 'ROUTE_VIEW', 'JOURNEY_VIEW',
    'RESERVATION_CREATE', 'RESERVATION_VIEW_SELF', 'RESERVATION_VIEW',
    'RESERVATION_CANCEL_SELF', 'RESERVATION_CANCEL',
    'CHECKIN_VIEW', 'CHECKIN_EXECUTE', 'REPORT_VIEW'
) WHERE r.name = 'STORE_MANAGER';

-- USER: self-service
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.name IN (
    'USER_VIEW_SELF', 'USER_UPDATE_SELF', 'JOURNEY_VIEW', 'ROUTE_VIEW',
    'RESERVATION_CREATE', 'RESERVATION_VIEW_SELF', 'RESERVATION_CANCEL_SELF'
) WHERE r.name = 'USER';
