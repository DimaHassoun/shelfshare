ALTER TABLE users ADD COLUMN demo_expires_at DATETIME(6) NULL;
CREATE INDEX idx_users_demo_expires_at ON users (demo_expires_at);