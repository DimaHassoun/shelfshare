CREATE TABLE shelves (
    id       VARCHAR(36) PRIMARY KEY,
    name     VARCHAR(50) NOT NULL,
    owner_id VARCHAR(36) NOT NULL
);