CREATE TABLE users (
    id       VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO users (id, username)
VALUES ('1', 'demo');