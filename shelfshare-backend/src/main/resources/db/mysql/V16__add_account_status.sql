ALTER TABLE
    users
ADD
    COLUMN account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
ADD
    COLUMN deletion_requested_at DATETIME(6) NULL,
ADD
    CONSTRAINT chk_account_status CHECK (
        account_status COLLATE utf8mb4_0900_as_cs IN (
            'ACTIVE',
            'PENDING_DELETION'
        )
    ),
ADD
    CONSTRAINT chk_users_deletion_timestamp CHECK (
        (
            account_status = 'ACTIVE'
            AND deletion_requested_at IS NULL
        )
        OR (
            account_status = 'PENDING_DELETION'
            AND deletion_requested_at IS NOT NULL
        )
    );