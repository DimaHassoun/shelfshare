# ShelfShare

**A full-stack book-sharing platform where readers organize their physical books on digital shelves and discover other people's libraries.**

`Java` · `Spring Boot` · `MySQL` · `React` · `TypeScript` · `Redux Toolkit`

> **Status: work in progress.** The app is deployed on Render but not yet opened to the public. Image upload, the public demo mode and email verification are still to come. (see [Roadmap](#roadmap)).

## Live Application

**[Open ShelfShare](https://demo-shelf-share-by-dima.onrender.com/login)**

> **Note:** The application is currently under active development. You can register using any placeholder information to explore the application. Email verification is currently disabled, so no real email address is required.

## Screenshots

### My Library
![My Library](images/screenshots/library.png)

### Shelf View
![Shelf View](images/screenshots/shelf.png)

### Discover
![Discover](images/screenshots/discover1.png)

![Discover](images/screenshots/discover2.png)

### Profile
![Profile](images/screenshots/profile1.png)

![Profile](images/screenshots/profile2.png)

### Privacy
![Privacy](images/screenshots/privacy.png)

### Entity Relationship Diagram
![ERD](images/screenshots/erd.png)
---

## Overview

Users list the real, physical books they own, arrange them on customizable shelves, and choose how each book is offered:

| Status           | Meaning                                       |
| ---------------- | --------------------------------------------- |
| **Display only** | Visible on the shelf, not available to others |
| **For sale**     | Listed with a price (ILS)                     |
| **Free**         | Offered as a giveaway                         |

Other users can browse libraries and shelves. ShelfShare only helps readers find each other; the hand-over itself is arranged directly between users.

## What is implemented

**Frontend (React + TypeScript)**
- Real login/signup, route guards, session handling and an offline/reconnect banner.
- Personal library with multiple shelves; add, edit, delete and move books between shelves, with server-side search, sort, status/genre filters and responsive pagination.
- Discover: search books across open libraries (status, genre, city, sort) and browse library cards (username search, city filter, sort); visit other users' libraries and public profiles.
- Profile with privacy controls (open library, hand-off preference, Instagram handle) and saved locations. The city is chosen from the official list and shown in English and Hebrew.
- Account deletion with password confirmation and a 15-day grace period; a dialog at login lets the user cancel it.
- Image crop UI (pointer and keyboard) and toast notifications; a shared modal system (focus handling, nested dialogs). Image storage is not built yet.
- Forgot-password and reset pages, change password in Settings.
- Accessibility work: keyboard access, focus management, skip link, page titles, linked form errors, announced messages and text direction for Hebrew or Arabic content. Not yet audited, so no compliance is claimed.
- Error-recovery screen for crashed pages.

**Backend (Java + Spring Boot)**
- REST API for shelves, books (with a closed set of genres), book–shelf links, user locations, user profiles, Discover (users and books) and book requests (no UI yet).
- Asynchronous email for account deletion, password reset and change, and accepted requests, with SMTP enabled by configuration and a log-only fallback.
- Public and owner profile views as separate DTOs; privacy settings that the server applies before anything is sent.
- MySQL schema managed with Flyway migrations; JPA/Hibernate mapping.
- Request validation and one consistent error format (400, 404, 409, 429, 503).
- Session-cookie authentication (Spring Security): signup, login, logout, Argon2id hashing, password policy, CSRF protection, rate limiting.
- Account deletion with a 15-day grace period; a scheduled job permanently removes expired accounts in small transactions.
- Password reset (one-time hashed tokens) and password change, which end every older session.

## Engineering highlights

- **Data integrity in the database, not only in code.** Composite foreign keys guarantee a book can only sit on a shelf with the same owner; CHECK constraints enforce valid statuses and prices; cascade and restrict rules decide what happens on delete.
- **Per-user ownership rules.** Every change is looked up by id *and* owner, so another user's resource and a missing one return the identical 404. The client can never supply an owner id.
- **Privacy by response shape.** A field a user did not share is absent from the JSON, not null and not hidden by the UI. Public and owner views use different DTOs, and tests assert the raw JSON. A closed library looks exactly like a missing one to everybody else.
- **Concurrency.** Rules that no constraint can express (a book must stay on at least one shelf, a shelf must be empty to be deleted, a cap on locations per user, only one accepted request per book) are protected with transactions and pessimistic row locks taken in one fixed order to avoid deadlocks. Lock timeouts return a 503 with `Retry-After`.
- **Query performance and paging.** A page of books is read with a fixed number of SQL statements; an N+1 problem was measured and removed. Lists are paged on the server: size is capped (400 instead of silently clamping), the offset depth is limited, and sorting uses a whitelist of keys that always ends with the id, so pages never repeat or skip rows. Paging a collection fetch join is done in two steps (a page of ids, then one fetch join). Discover builds a whole page of user cards (city and free-book count included) in one SQL statement.
- **Safe search and filters.** Search text has a length limit and `%`, `_` and `\` are escaped so they match literally; status and genre are enums, so an unknown value is a 400. The same filter is applied to the page query and the count query.
- **Tested against a real database.** Over 500 backend tests (plus the Vitest frontend suite) run integration tests on MySQL 8.4 in a container (Testcontainers), including two-user ownership tests, concurrent-request race tests and deterministic lock-wait tests. Architecture rules (for example, which service may create books) are also checked by tests.
- **Authentication and abuse protection.** Server-side sessions (`HttpOnly`, `SameSite`, session id rotated on login), CSRF cookie flow for the SPA, identical errors for unknown email and wrong password, token-bucket rate limits, and a semaphore that caps concurrent Argon2 hashes (503 + `Retry-After` when full).
- **Account lifecycle.** A pending-deletion account is hidden from every public read and restricted to three requests; the purge job locks and re-checks the account in each small transaction, so a late cancel cannot leave a half-deleted account.
- **Email safety.** Mail is sent only after the database transaction commits and off the request thread; message headers are protected against injection, and recipients and bodies are never logged.
- **One-time reset tokens.** Password reset tokens are securely handled by storing only their SHA-256 hashes. Each token is single-use and expires after 30 minutes. The credentials_version mechanism invalidates existing sessions following a password reset. The API returns identical responses for known and unknown email addresses to prevent account enumeration. 

## Tech stack
 
| Layer    | Technology                                                                |
| -------- | ------------------------------------------------------------------------- |
| Frontend | React, TypeScript, Vite, Redux Toolkit, React Router, CSS Modules, Vitest |
| Backend  | Java, Spring Boot, Spring Security, Argon2id (spring-security-crypto + Bouncy Castle), Spring Data JPA / Hibernate, Maven |
| Database | MySQL 8.4 (local, tests), TiDB Cloud Starter (public demo), Flyway migrations |
| Testing  | JUnit 5, MockMvc, Testcontainers with MySQL 8.4, Vitest                   |
| Tooling  | Git, GitHub, Docker Compose, Caddy, Render, Mailpit                       |

## Architecture

The backend is organized **by feature** (`shelf`, `book`, `bookshelf`, `location`, `user`, `discover`, `auth`, `mail`, `purge`, `common`), with controller → service → repository layers inside each feature. Controllers return DTOs, never entities; services own transactions and business rules; features talk to each other through services, not repositories (the Discover and incoming-request read queries are the documented exceptions).

> **Security note:** every endpoint except signup, login, forgot-password and reset-password requires a session. State-changing requests need the CSRF header. In production set `server.forward-headers-strategy` and the trusted proxy so rate limits see the real client IP.

## Getting started

### Frontend

Prerequisites: Node.js and npm.

```bash
cd shelfshare-frontend
npm install
npm run dev        # open the URL printed by Vite
npm test           # unit tests (Vitest)
```

### Backend

Prerequisites: JDK `21`, Maven, MySQL 8.4, and Docker.

```bash
cd shelfshare-backend
# Provide the database URL, user and password as environment variables
# (see src/main/resources/application.properties for the property names).
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev # Flyway creates the schema on startup
./mvnw test                                  # needs Docker running (Testcontainers)
```

The Argon2 tuning test is skipped by default; run `./mvnw test -Dtune=true` to include it.

**Reference data:** Flyway creates the `cities` table (`code`, `name_en`, `name_he`) empty. The Israeli locality list is not stored in this repository: load it into your own database from the official government localities dataset before creating locations. The tests use their own small test data set.

### Docker Compose

The full stack can be run with Docker Compose. Create a `.env` file in `shelfshare-backend/` for the database variables used by `compose.yaml`:

```dotenv
DB_NAME=replace-with-a-DB-Name
DOCKER_DB_NAME=replace-with-a-DOCKER_DB_NAME
DB_USER=replace-with-a-UserName
DB_PASSWORD=replace-with-a-password
DB_ROOT_PASSWORD=replace-with-a-root-password-DOCKER
```

Then run:

```bash
cd shelfshare-backend
docker compose up --build
```

Docker Compose starts MySQL 8.4, the Spring Boot API and the frontend behind Caddy, which serves everything from one origin at `https://localhost` and forwards `/api/*` to the API (the API itself has no published port). The integration test suite starts a separate disposable MySQL 8.4 Testcontainers instance and therefore needs Docker running.

### Local email (Mailpit):

ShelfShare uses Mailpit to capture outgoing emails during local development without sending real emails.

Start Mailpit using Docker: docker run -p 8025:8025 -p 1025:1025 axllent/mailpit

Enable email and configure the local SMTP connection in application-dev.properties:

app.mail.enabled=true
spring.mail.host=localhost
spring.mail.port=1025

Open http://localhost:8025 to view captured emails, including password-reset emails.

## Database tracks (MySQL and TiDB)

ShelfShare supports two database tracks: MySQL 8.4 for local development and integration testing, and TiDB Cloud Starter for the public demo. Flyway manages schema changes across both databases.

### Migration structure

Database scripts are organized into three directories:

```text
src/main/resources/db/
├── mysql/
│   └── V1–V20__...sql
├── tidb/
│   └── V20__...baseline.sql
└── migration/
    └── V21+__...sql
```

## Roadmap

- [x] React frontend on mock data
- [x] Spring Boot API: shelves, books, genres, book–shelf links, locations
- [x] Flyway migrations, validation, error handling
- [x] Integration and concurrency tests on MySQL
- [x] Server-side pagination, sorting, search and filters
- [x] Discover across users and books
- [x] User profiles and privacy rules enforced on the server
- [x] Authentication and registration (Spring Security)
- [x] Account deletion with grace period and scheduled purge
- [x] City-based pickup locations
- [x] Book request/claim API with accept email
- [x] Account-deletion and accepted-request email notifications (SMTP or log-only mode)
- [x] Frontend connected to the API (auth, shelves, books, Discover, profiles, privacy, locations)
- [x] Docker Compose with Caddy (single origin, HTTPS)
- [X] Password reset
- [x] Single-image deployment on Render
- [x] Keyboard and screen-reader fixes in the frontend
- [ ] Email verification
- [ ] Secure image upload
- [ ] Accessibility statement page and manual audit
- [ ] Public demo mode
- [ ] Book request UI

## About this project

I started reading regularly during COVID to improve my English, and it turned into a hobby I can't do without. I loved the idea of community libraries, the little wooden boxes where people leave and take books, and wanted to bring some of that into a virtual space where readers can show their collection and choose what to share.

ShelfShare is also my main practice project for full-stack development. I learned Spring Boot through a structured series of lessons with an AI mentor that reviews my code and challenges my decisions.

## Author

**Dima Hassoun**, Information Systems graduate from the University of Haifa 2026.
[LinkedIn](https://www.linkedin.com/in/dima-hassoun-37070b411/)
[GitHub](https://github.com/DimaHassoun)