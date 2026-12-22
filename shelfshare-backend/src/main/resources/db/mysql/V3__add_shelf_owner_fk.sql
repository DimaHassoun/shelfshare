ALTER TABLE shelves
ADD CONSTRAINT fk_shelves_owner
FOREIGN KEY (owner_id)
REFERENCES users(id);