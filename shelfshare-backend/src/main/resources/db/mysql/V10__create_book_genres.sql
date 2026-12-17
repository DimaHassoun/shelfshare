CREATE TABLE book_genres (
    book_id VARCHAR(36) NOT NULL,
    genre   VARCHAR(30) NOT NULL,
    CONSTRAINT pk_book_genres PRIMARY KEY (book_id, genre),
    CONSTRAINT fk_book_genres_book FOREIGN KEY (book_id)
        REFERENCES books (id) ON DELETE CASCADE,
    CONSTRAINT chk_book_genres_genre CHECK (
        genre COLLATE utf8mb4_0900_as_cs IN (
            'FICTION', 'NON_FICTION', 'MYSTERY', 'SCIENCE_FICTION', 'FANTASY',
            'BIOGRAPHY', 'HISTORY', 'SELF_HELP', 'ROMANCE', 'THRILLER',
            'PSYCHOLOGICAL_THRILLER', 'HORROR', 'YOUNG_ADULT', 'CHILDRENS',
            'POETRY', 'GRAPHIC_NOVEL', 'CLASSIC', 'ADVENTURE', 'SCIENCE',
            'PHILOSOPHY', 'RELIGION', 'TRAVEL', 'COOKING', 'ART', 'MUSIC',
            'HEALTH', 'BUSINESS', 'EDUCATION', 'POLITICS', 'SPORTS', 'TECHNOLOGY'
        )
    )
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;