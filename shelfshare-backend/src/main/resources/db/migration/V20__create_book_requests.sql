CREATE TABLE book_requests (
    id VARCHAR(36) NOT NULL,
    book_id VARCHAR(36) NOT NULL,
    requester_id VARCHAR(36) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_book_requests PRIMARY KEY (id),
    CONSTRAINT uk_book_requests_book_requester UNIQUE (book_id, requester_id),
    CONSTRAINT fk_book_requests_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    CONSTRAINT fk_book_requests_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
