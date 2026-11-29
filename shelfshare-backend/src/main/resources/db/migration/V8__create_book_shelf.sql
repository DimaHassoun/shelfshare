CREATE TABLE book_shelf (
    book_id VARCHAR(36) NOT NULL,
    shelf_id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(36) NOT NULL,
    CONSTRAINT pk_book_shelf PRIMARY KEY (book_id, shelf_id),
    CONSTRAINT fk_bs_book FOREIGN KEY (book_id, owner_id) REFERENCES books (id, owner_id),
    CONSTRAINT fk_bs_shelf FOREIGN KEY (shelf_id, owner_id) REFERENCES shelves (id, owner_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;