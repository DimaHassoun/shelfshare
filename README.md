# ShelfShare

**A full-stack book-sharing platform where readers organize their physical books on digital shelves and discover other people's libraries.**

`Java` · `Spring Boot` · `MySQL` · `React` · `TypeScript` · `Redux Toolkit`

> **Status: work in progress.** The Spring Boot REST API is built and tested (authentication, shelves, books, book-shelf links, locations, user profiles, Discover, account deletion, email notifications and book requests). The frontend uses the real API for login/signup and shelves; books, users and locations are still on mock data. Secure image upload and email verification/password reset remain next (see [Roadmap](#roadmap)).

## Screenshots

### My Library
![My Library](images/screenshots/library.png)

### Shelf View
![Shelf View](images/screenshots/shelf.png)

### Discover
![Discover](images/screenshots/discover.png)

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

**Frontend (React + TypeScript, mock data)**
- Personal library with multiple shelves; add, edit, delete and move books between shelves.
- Discover page with library cards and title search; other users' libraries and profiles.
- Profile with privacy controls (what contact details and address are shared) and saved locations.
- Shelf page with search, sort, status/genre filters and responsive pagination.
- Image upload with client-side crop, shared modal system (focus handling, nested dialogs), toast notifications.
- Real login/signup, route guards, shelves list and shelf writes connected to the API; pending-deletion banner and delete-account dialog.

**Backend (Java + Spring Boot)**
- REST API for shelves, books (with a closed set of genres), book–shelf links, user locations, user profiles and Discover.
- City-based pickup locations with a public featured location and an incoming book-request/claim flow.
- Asynchronous email notifications for account deletion and accepted book claims, with SMTP enabled by configuration and a log-only fallback.
- Public and owner profile views as separate DTOs; privacy settings (open library, hand-off, Instagram handle) that the server applies before anything is sent.
- MySQL schema managed with Flyway migrations; JPA/Hibernate mapping.
- Request validation and one consistent error format (400, 404, 409, 503).
- Session-cookie authentication (Spring Security): signup, login, logout, Argon2id hashing, password policy, CSRF protection, rate limiting.
- Account deletion with a 15-day grace period; a scheduled job permanently removes expired accounts in small transactions.

## Engineering highlights

- **Data integrity in the database, not only in code.** Composite foreign keys guarantee a book can only sit on a shelf with the same owner; CHECK constraints enforce valid statuses and prices; cascade and restrict rules decide what happens on delete.
- **Per-user ownership rules.** Every change is looked up by id *and* owner, so another user's resource and a missing one return the identical 404. The client can never supply an owner id.
- **Privacy by response shape**. A field a user did not share is absent from the JSON, not null and not hidden by the UI. Public and owner views use different DTOs, and tests assert the raw JSON.
- **Concurrency.** Rules that no constraint can express (a book must stay on at least one shelf, a shelf must be empty to be deleted, a cap on locations per user) are protected with transactions and pessimistic row locks taken in one fixed order to avoid deadlocks. Lock timeouts return a 503 with `Retry-After`.
- **Query performance and paging.** A shelf's books are read with a fixed number of SQL statements; an N+1 problem was measured and removed. Lists are paged on the server: size is capped (400 instead of silently clamping), the offset depth is limited, and sorting uses a whitelist of keys that always ends with the id, so pages never repeat or skip rows. Paging a collection fetch join is done in two steps (a page of ids, then one fetch join) instead of letting Hibernate slice in memory. Discover builds a whole page of user cards (city and free-book count included) in one SQL statement.
- **Safe search and filters.** Search text has a length limit and `%`, `_` and `\` are escaped so they match literally; status and genre are enums, so an unknown value is a 400. The same filter is applied to the page query and the count query, and a book keeps all its genres when filtered by one.
- **Tested against a real database.** The test suite runs integration tests on MySQL 8.4 in a container (Testcontainers), including two-user ownership tests, concurrent-request race tests and deterministic lock-wait tests. Architecture rules (for example, which service may create books) are also checked by tests.
- **Authentication and abuse protection.** Server-side sessions (`HttpOnly`, `SameSite`, session id rotated on login), CSRF cookie flow for the SPA, identical errors for unknown email and wrong password, token-bucket rate limits, and a semaphore that caps concurrent Argon2 hashes (503 + `Retry-After` when full).
- **Account lifecycle.** A pending-deletion account is hidden from every public read and restricted to three requests; the purge job locks and re-checks the account in each small transaction, so a late cancel cannot leave a half-deleted account.

## Tech stack

| Layer    | Technology                                                                |
| -------- | ------------------------------------------------------------------------- |
| Frontend | React, TypeScript, Vite, Redux Toolkit, React Router, CSS Modules, Vitest |
| Backend  | Java, Spring Boot, Spring Security, Argon2id (spring-security-crypto + Bouncy Castle), Spring Data JPA / Hibernate, Maven |
| Database | MySQL 8.4, Flyway migrations                                             |
| Testing  | JUnit 5, MockMvc, Testcontainers with MySQL 8.4                          |
| Tooling  | Git, GitHub, Docker Compose, Caddy                                       |

## Architecture

The backend is organized **by feature** (`shelf`, `book`, `bookshelf`, `location`, `user`, `common`), with controller → service → repository layers inside each feature. Controllers return DTOs, never entities; services own transactions and business rules; features talk to each other through services, not repositories.

### API overview

| Resource         | Endpoints                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shelves          | `GET /api/shelves?page&size` (the caller's own shelves, paged), `GET/PUT /api/shelves/{id}`, `DELETE /api/shelves/{id}`, `POST /api/shelves`                                                                                                                                                                                  |
| Books on a shelf | `GET /api/shelves/{shelfId}/books?page&size&sort&direction&status&genre&q` (`sort` = `TITLE`, `AUTHOR` or `ADDED`; `direction` = `ASC` or `DESC`; size 1 to 50; `q` 2 to 50 characters), `POST /api/shelves/{shelfId}/books`, `PUT` / `DELETE /api/shelves/{shelfId}/books/{bookId}`, `POST /api/shelves/books/{bookId}/move` |
| Books            | `GET/PUT/DELETE /api/books/{id}`                                                                                                                                                                                                                                                                                              |
| Locations        | `GET/POST /api/locations`, `DELETE /api/locations/{id}`, `PUT /api/locations/{id}/public`, `DELETE /api/locations/public`                                                                                                                                                                                                     |
| Users            | `GET /api/users?page&size&sort&direction` (Discover cards, open libraries only), `GET /api/users/{username}` (public profile), `GET /api/users/me`, `PUT /api/users/me/profile`, `PUT /api/users/me/privacy`                                                                                                                  |
| Auth             | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`                                                                                                                                                                                                                                                      |
| Account deletion | `POST /api/users/me/deletion-request` (needs current password), `DELETE /api/users/me/deletion-request` (cancel)                                                                                                                                                                                                              |
| Cities           | `GET /api/cities`                                                                                                                                                                                                                                                                                                             |
| Book requests    | `POST /api/books/{bookId}/requests`, `GET /api/requests/incoming?page&size`, `POST /api/requests/{id}/accept`                                                                                                                                                                                                                |

> **Security note:** every endpoint except signup and login requires a session. State-changing requests need the CSRF header. In production set `server.forward-headers-strategy` and the trusted proxy so rate limits see the real client IP.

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

### Docker Compose

The full stack can be run with Docker Compose. Create a `.env` file in `shelfshare-backend/` for the database variables used by `compose.yaml`:

```dotenv
DB_NAME=replace-with-a-DB-Name
DB_USER=replace-with-a-UserName
DB_PASSWORD=replace-with-a-password
DB_ROOT_PASSWORD=replace-with-a-root-password
```

Then run:

```bash
cd shelfshare-backend
docker compose up --build
```

Docker Compose starts MySQL 8.4, the Spring Boot API and the frontend behind Caddy on ports 80/443. The integration test suite starts a separate disposable MySQL 8.4 Testcontainers instance and therefore needs Docker running.

## Roadmap

- [x] React frontend on mock data
- [x] Frontend authentication and shelves connected to the API
- [x] Spring Boot API: shelves, books, genres, book–shelf links, locations
- [x] Flyway migrations, validation, error handling
- [x] Integration and concurrency tests on MySQL
- [x] Server-side pagination and sorting (size cap, offset limit, sort whitelist)
- [x] Server-side search and filters on a shelf (title/author, status, genre)
- [x] Discover across users
- [x] User profiles and privacy rules enforced on the server
- [x] Authentication and registration (Spring Security)
- [x] Account deletion with grace period and scheduled purge
- [x] City-based pickup locations
- [x] Book request/claim flow
- [x] Docker Compose deployment for the database, API and frontend
- [x] Account-deletion and claim email notifications (SMTP or log-only mode)
- [ ] Email verification and password reset
- [ ] Secure image upload and storage

## About this project

I started reading regularly during COVID to improve my English, and it turned into a hobby I can't do without. I loved the idea of community libraries, the little wooden boxes where people leave and take books, and wanted to bring some of that into a virtual space where readers can show their collection and choose what to share.

ShelfShare is also my main practice project for full-stack development. I write all the code myself; I learned Spring Boot through a structured series of lessons with an AI mentor that reviews my code and challenges my decisions.

### Entity Relationship Diagram
![ERD](images/screenshots/erd.png)

## Author

**Dima Hassoun**, Information Systems graduate from the University of Haifa 2026.
[LinkedIn](https://www.linkedin.com/in/dima-hassoun-37070b411/)
[GitHub](https://github.com/DimaHassoun)