-- Source: Israeli Population and Immigration Authority localities dataset, data.gov.il "citiesandsettelments"
-- Generated: 2026-12-09
-- Cleaned with tools/localities/clean_localities.py
-- English names are intentionally non-unique; code is the identity.

CREATE TABLE cities (
    code INT NOT NULL PRIMARY KEY,
    name_en VARCHAR(100) NOT NULL,
    name_he VARCHAR(100) NOT NULL,
    INDEX ix_cities_name_en (name_en)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
