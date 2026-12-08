ALTER TABLE shelves
    MODIFY name VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
    ADD CONSTRAINT uk_shelves_owner_name UNIQUE (owner_id, name);