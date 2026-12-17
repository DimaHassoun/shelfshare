ALTER TABLE pickup_addresses ADD COLUMN city_code INT NULL;

UPDATE pickup_addresses pa
SET pa.city_code = (
    SELECT c.code
    FROM cities c
    WHERE c.name_en = pa.city OR c.name_he = pa.city
    LIMIT 1
);

ALTER TABLE pickup_addresses
    MODIFY COLUMN city_code INT NOT NULL,
    ADD CONSTRAINT fk_locations_city FOREIGN KEY (city_code) REFERENCES cities(code),
    DROP COLUMN city;
