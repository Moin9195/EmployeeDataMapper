
CREATE TABLE IF NOT EXISTS mapping_configurations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    mapping JSON NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_mapping_configurations_id
ON mapping_configurations(id);

CREATE INDEX IF NOT EXISTS ix_mapping_configurations_name
ON mapping_configurations(name);
