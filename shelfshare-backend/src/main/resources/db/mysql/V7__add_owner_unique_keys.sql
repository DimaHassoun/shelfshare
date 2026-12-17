ALTER TABLE books
ADD CONSTRAINT uk_books_id_owner
UNIQUE (id, owner_id);

ALTER TABLE shelves
ADD CONSTRAINT uk_shelves_id_owner
UNIQUE (id, owner_id);