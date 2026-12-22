CREATE TABLE pickup_addresses (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    owner_id VARCHAR(36) NOT NULL,
    city VARCHAR(50) NOT NULL,
    street VARCHAR(100) NOT NULL,
    house_num VARCHAR(10) NULL,
    apartment_num VARCHAR(10) NULL,
    CONSTRAINT fk_locations_owner FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

ALTER TABLE
    users
ADD
    COLUMN featured_address_id VARCHAR(36) NULL,
ADD
    CONSTRAINT fk_users_featured_address FOREIGN KEY (featured_address_id) REFERENCES pickup_addresses (id) ON DELETE
SET
    NULL;