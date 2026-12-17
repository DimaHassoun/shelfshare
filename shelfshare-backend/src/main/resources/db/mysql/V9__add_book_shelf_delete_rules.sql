ALTER TABLE book_shelf
    DROP FOREIGN KEY fk_bs_book,
    DROP FOREIGN KEY fk_bs_shelf;

ALTER TABLE book_shelf
    ADD CONSTRAINT fk_bs_book
        FOREIGN KEY (book_id, owner_id)
        REFERENCES books (id, owner_id)
        ON DELETE CASCADE,

    ADD CONSTRAINT fk_bs_shelf
        FOREIGN KEY (shelf_id, owner_id)
        REFERENCES shelves (id, owner_id)
        ON DELETE RESTRICT;