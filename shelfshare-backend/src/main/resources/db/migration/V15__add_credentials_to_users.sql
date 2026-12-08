ALTER TABLE users
    MODIFY username VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs NOT NULL,
    ADD COLUMN email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs NULL,
    ADD COLUMN password_hash VARCHAR(255) NULL,
    ADD CONSTRAINT uk_users_email UNIQUE (email),
    ADD CONSTRAINT chk_users_credentials_together
        CHECK ((email IS NULL AND password_hash IS NULL)
            OR (email IS NOT NULL AND password_hash IS NOT NULL));