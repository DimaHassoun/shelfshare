ALTER TABLE users
    ADD COLUMN first_name        VARCHAR(50)  NULL,
    ADD COLUMN last_name         VARCHAR(50)  NULL,
    ADD COLUMN bio               VARCHAR(500) NULL,
    ADD COLUMN is_open_library   BOOLEAN      NOT NULL DEFAULT FALSE,
        ADD COLUMN preferred_handoff VARCHAR(30)  NOT NULL DEFAULT 'NO_PREFERENCE',
    ADD COLUMN whatsapp_number   VARCHAR(16)  NULL,
    ADD COLUMN shares_whatsapp   BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT chk_users_first_name
        CHECK (first_name IS NULL OR CHAR_LENGTH(TRIM(first_name)) BETWEEN 1 AND 50),
    ADD CONSTRAINT chk_users_last_name
        CHECK (last_name IS NULL OR CHAR_LENGTH(TRIM(last_name)) BETWEEN 1 AND 50),
    ADD CONSTRAINT chk_users_preferred_handoff
        CHECK (CAST(preferred_handoff AS BINARY) IN
               ('NO_PREFERENCE', 'MEET_NEARBY', 'PICKUP_FROM_MY_LIBRARY', 'MESSAGE_ME_FIRST')),
    ADD CONSTRAINT chk_users_whatsapp_e164
        CHECK (whatsapp_number IS NULL OR whatsapp_number REGEXP '^[+][1-9][0-9]{7,14}$'),
    ADD CONSTRAINT chk_users_whatsapp_consistent
        CHECK (shares_whatsapp = FALSE OR whatsapp_number IS NOT NULL);