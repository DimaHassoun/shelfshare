-- Phone numbers are removed completely (privacy decision).
-- The CHECK constraints that use the old columns must be dropped in the same statement.
ALTER TABLE users
    DROP CHECK chk_users_whatsapp_consistent,
    DROP CHECK chk_users_whatsapp_e164,
    DROP COLUMN shares_whatsapp,
    DROP COLUMN whatsapp_number,
    ADD COLUMN instagram_handle VARCHAR(30) NULL,
    ADD COLUMN shares_instagram BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT chk_users_instagram_format
        CHECK (instagram_handle IS NULL OR instagram_handle REGEXP '^[A-Za-z0-9._]{1,30}$'),
    ADD CONSTRAINT chk_users_instagram_consistent
        CHECK (shares_instagram = FALSE OR instagram_handle IS NOT NULL);