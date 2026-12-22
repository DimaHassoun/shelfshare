CREATE table books (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    owner_id VARCHAR(36) NOT NULL,
    title VARCHAR(150) NOT NULL,
    author VARCHAR(100) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    book_condition VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    price DECIMAL(10, 2) NULL,
    CONSTRAINT fk_books_owner FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT chk_books_status CHECK (
        status COLLATE utf8mb4_0900_as_cs IN ('DISPLAY', 'FOR_SALE', 'GIVEAWAY')
    ),
    CONSTRAINT chk_books_condition CHECK (
        book_condition COLLATE utf8mb4_0900_as_cs IN ('LIKE_NEW', 'VERY_GOOD', 'GOOD', 'WELL_LOVED')
    ),
    CONSTRAINT chk_books_price CHECK (
        (
            status = 'FOR_SALE'
            AND price IS NOT NULL
            AND price > 0
        )
        OR (
            status <> 'FOR_SALE'
            AND price IS NULL
        )
    )
);