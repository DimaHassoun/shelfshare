ALTER TABLE pickup_addresses
    MODIFY COLUMN street VARCHAR(100) NULL,
    ADD CONSTRAINT chk_locations_street_for_numbers
        CHECK (street IS NOT NULL OR (house_num IS NULL AND apartment_num IS NULL));
