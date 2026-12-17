-- TiDB baseline: the final schema of the MySQL migrations V1-V20 in one file.
-- Runs only with app.db.flavor=tidb, on an EMPTY database. V21+ live in db/migration and run on both.
-- Differences: no utf8mb4_0900_as_cs (utf8mb4_0900_bin instead: the app already lower-cases
-- username and email), created_at default is CURRENT_TIMESTAMP(6) (session time zone is UTC, see the URL),
-- enum checks use CAST(... AS BINARY) for case-sensitivity, one clause per ALTER.

CREATE TABLE users (
    id VARCHAR(36) NOT NULL,
    username VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
    first_name VARCHAR(50) NULL,
    last_name VARCHAR(50) NULL,
    bio VARCHAR(500) NULL,
    is_open_library BOOLEAN NOT NULL DEFAULT FALSE,
    preferred_handoff VARCHAR(30) NOT NULL DEFAULT 'NO_PREFERENCE',
    instagram_handle VARCHAR(30) NULL,
    shares_instagram BOOLEAN NOT NULL DEFAULT FALSE,
    featured_address_id VARCHAR(36) NULL,
    email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NULL,
    password_hash VARCHAR(255) NULL,
    account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    deletion_requested_at DATETIME(6) NULL,
    CONSTRAINT pk_users PRIMARY KEY (id),
    UNIQUE KEY username (username),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT chk_users_first_name
        CHECK (first_name IS NULL OR CHAR_LENGTH(TRIM(first_name)) BETWEEN 1 AND 50),
    CONSTRAINT chk_users_last_name
        CHECK (last_name IS NULL OR CHAR_LENGTH(TRIM(last_name)) BETWEEN 1 AND 50),
    CONSTRAINT chk_users_preferred_handoff
        CHECK (CAST(preferred_handoff AS BINARY) IN
               ('NO_PREFERENCE', 'MEET_NEARBY', 'PICKUP_FROM_MY_LIBRARY', 'MESSAGE_ME_FIRST')),
    CONSTRAINT chk_users_instagram_format
        CHECK (instagram_handle IS NULL OR instagram_handle REGEXP '^[A-Za-z0-9._]{1,30}$'),
    CONSTRAINT chk_users_instagram_consistent
        CHECK (shares_instagram = FALSE OR instagram_handle IS NOT NULL),
    CONSTRAINT chk_users_credentials_together
        CHECK ((email IS NULL AND password_hash IS NULL)
            OR (email IS NOT NULL AND password_hash IS NOT NULL)),
    CONSTRAINT chk_account_status
        CHECK (CAST(account_status AS BINARY) IN ('ACTIVE', 'PENDING_DELETION')),
    CONSTRAINT chk_users_deletion_timestamp
        CHECK ((account_status = 'ACTIVE' AND deletion_requested_at IS NULL)
            OR (account_status = 'PENDING_DELETION' AND deletion_requested_at IS NOT NULL))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

INSERT INTO users (id, username) VALUES ('1', 'demo');

CREATE TABLE cities (
    code INT NOT NULL PRIMARY KEY,
    name_en VARCHAR(100) NOT NULL,
    name_he VARCHAR(100) NOT NULL,
    INDEX ix_cities_name_en (name_en)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE pickup_addresses (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(36) NOT NULL,
    city_code INT NOT NULL,
    street VARCHAR(100) NULL,
    house_num VARCHAR(10) NULL,
    apartment_num VARCHAR(10) NULL,
    CONSTRAINT pk_pickup_addresses PRIMARY KEY (id),
    CONSTRAINT fk_locations_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    CONSTRAINT fk_locations_city FOREIGN KEY (city_code) REFERENCES cities (code),
    CONSTRAINT chk_locations_street_for_numbers
        CHECK (street IS NOT NULL OR (house_num IS NULL AND apartment_num IS NULL))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

ALTER TABLE users
    ADD CONSTRAINT fk_users_featured_address
        FOREIGN KEY (featured_address_id) REFERENCES pickup_addresses (id) ON DELETE SET NULL;

CREATE TABLE shelves (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL,
    owner_id VARCHAR(36) NOT NULL,
    CONSTRAINT pk_shelves PRIMARY KEY (id),
    CONSTRAINT fk_shelves_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    CONSTRAINT uk_shelves_owner_name UNIQUE (owner_id, name),
    CONSTRAINT uk_shelves_id_owner UNIQUE (id, owner_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE books (
    id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(36) NOT NULL,
    title VARCHAR(150) NOT NULL,
    author VARCHAR(100) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    book_condition VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    price DECIMAL(10, 2) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_books PRIMARY KEY (id),
    CONSTRAINT fk_books_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    CONSTRAINT uk_books_id_owner UNIQUE (id, owner_id),
    CONSTRAINT chk_books_status
        CHECK (CAST(status AS BINARY) IN ('DISPLAY', 'FOR_SALE', 'GIVEAWAY')),
    CONSTRAINT chk_books_condition
        CHECK (CAST(book_condition AS BINARY) IN ('LIKE_NEW', 'VERY_GOOD', 'GOOD', 'WELL_LOVED')),
    CONSTRAINT chk_books_price
        CHECK ((status = 'FOR_SALE' AND price IS NOT NULL AND price > 0)
            OR (status <> 'FOR_SALE' AND price IS NULL))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE book_genres (
    book_id VARCHAR(36) NOT NULL,
    genre VARCHAR(30) NOT NULL,
    CONSTRAINT pk_book_genres PRIMARY KEY (book_id, genre),
    CONSTRAINT fk_book_genres_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    CONSTRAINT chk_book_genres_genre CHECK (CAST(genre AS BINARY) IN (
        'FICTION', 'NON_FICTION', 'MYSTERY', 'SCIENCE_FICTION', 'FANTASY',
        'BIOGRAPHY', 'HISTORY', 'SELF_HELP', 'ROMANCE', 'THRILLER',
        'PSYCHOLOGICAL_THRILLER', 'HORROR', 'YOUNG_ADULT', 'CHILDRENS',
        'POETRY', 'GRAPHIC_NOVEL', 'CLASSIC', 'ADVENTURE', 'SCIENCE',
        'PHILOSOPHY', 'RELIGION', 'TRAVEL', 'COOKING', 'ART', 'MUSIC',
        'HEALTH', 'BUSINESS', 'EDUCATION', 'POLITICS', 'SPORTS', 'TECHNOLOGY'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE book_shelf (
    book_id VARCHAR(36) NOT NULL,
    shelf_id VARCHAR(36) NOT NULL,
    owner_id VARCHAR(36) NOT NULL,
    CONSTRAINT pk_book_shelf PRIMARY KEY (book_id, shelf_id),
    CONSTRAINT fk_bs_book FOREIGN KEY (book_id, owner_id)
        REFERENCES books (id, owner_id) ON DELETE CASCADE,
    CONSTRAINT fk_bs_shelf FOREIGN KEY (shelf_id, owner_id)
        REFERENCES shelves (id, owner_id) ON DELETE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

CREATE TABLE book_requests (
    id VARCHAR(36) NOT NULL,
    book_id VARCHAR(36) NOT NULL,
    requester_id VARCHAR(36) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT pk_book_requests PRIMARY KEY (id),
    CONSTRAINT uk_book_requests_book_requester UNIQUE (book_id, requester_id),
    CONSTRAINT fk_book_requests_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE CASCADE,
    CONSTRAINT fk_book_requests_requester FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;