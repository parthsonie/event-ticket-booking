# DEVELOPMENT.md — How we build this, step by step

Audience: a junior developer + their AI agent. Keep every step small.

## 1. The Red → Green → Refactor loop

```
RED       Write ONE small failing test. Run it. See it fail for the RIGHT reason. Commit:  test: ...
GREEN     Write the SMALLEST code that makes it pass. Run all tests. Commit:               feat: ...
REFACTOR  Clean names/duplication. Tests must stay green. Commit:                          refactor: ...
```

Rules:
- A test that passes on its first run is suspicious — you may have tested nothing.
- Name tests as sentences: `it("rejects booking when tickets exceed seats available")`.
- Use **Arrange / Act / Assert** blocks with blank lines between, so a beginner can read them.
- Test **behaviour**, not implementation details.
- Unit-test services with **fake repositories**. Integration-test endpoints with **Supertest against a real test database**.

## 2. Build order (each bullet = several tiny RED/GREEN cycles)

**Phase 0 — Setup**
1. `git init` (fresh repo), add `.gitignore`, `.env.example`, `.gitmessage`.
2. Add these rule files and commit: `docs: add agent rules, design system and requirements`.
3. Scaffold backend (TS, Express, Prisma, Vitest, Supertest) and frontend (Vite React TS, Tailwind, Vitest, RTL). Commit scaffolds.
4. Prisma schema: `User`, `Event`, `Booking` (see §4). Add a test database config.

**Phase 1 — Auth (backend)**
- Register: valid → 201, hashed password, no hash in response; duplicate email → 409; weak/invalid input → 400.
- Login: correct → JWT; wrong password / unknown email → 401 (same message for both).
- `authenticate` middleware: no/invalid/expired token → 401.
- `requireAdmin` middleware: normal user → 403.

**Phase 2 — Events (backend)**
- Create (admin): all fields stored; duplicate `eventCode` → 409; non-admin → 403; invalid price/seats/date → 400.
- List upcoming: only future events, sorted by date.
- Search: by name, venue, category, date range, price range, and combinations; no match → empty list (not an error).
- Update (admin): partial updates; changing to an existing code → 409; unknown id → 404.
- Delete (admin): removes event; unknown id → 404. (Decision to document: what happens to existing bookings — default: block delete with 409 if confirmed bookings exist, or cancel them; ask the developer and record the decision in `docs/INTERVIEW_PREP.md`.)
- Add seats (admin): `seats` must be whole number ≥ 1; seats available increase by that amount.

**Phase 3 — Bookings (backend)**
- Book: valid → booking `confirmed`, `totalPrice = priceAtBooking × tickets`, seats decrease.
- Reject (seats unchanged each time): `0`, negative, decimal, string, missing, more than available; past/started event; unknown event.
- Price snapshot: later event price change does not alter old booking totals.
- My bookings: returns only the logged-in user's bookings.
- Cancel: owner only (other user → 403), before event start only, marks `cancelled`, returns tickets to seats; second cancel → 409; unknown id → 404.
- Concurrency: two simultaneous bookings for the last seat → exactly one succeeds.

**Phase 4 — Frontend (test behaviour with RTL, build UI per `DESIGN.md`)**
Order: design tokens + UI kit → auth pages → events dashboard + `TicketCard` → search/filter → booking modal → My Bookings + cancel → admin panel → polish, responsive, accessibility.

**Phase 5 — Finish**
- Coverage report saved to `docs/test-report/` (HTML or text) and summarised in README.
- Screenshots in `docs/screenshots/`.
- README completed using `docs/README.template.md`.
- All AI chat exports placed unedited in `prompts/`.
- Optional: deploy (Vercel for frontend, Railway or Render for the backend, plus a MySQL host — see §5).
- Final check against `docs/REQUIREMENTS.md`.

## 3. API response conventions

- Success: JSON body, correct status (200/201/204).
- Errors: `{ "error": { "code": "EVENT_CODE_TAKEN", "message": "An event with code MAR-27 already exists." } }`
- Messages are written for humans, never leak stack traces or SQL.
- Dates are ISO-8601 in UTC (`2027-03-14T18:30:00.000Z`); the frontend converts to local time.
- Money stored as **integer minor units** (paise/cents) to avoid floating-point bugs; formatted only in the UI.

## 4. Data model (starting point)

```
User     id, name, email (unique), passwordHash, role ('USER' | 'ADMIN'), createdAt
Event    id, eventCode (unique), name, venue, category, startsAt, ticketPrice, seatsAvailable, createdAt, updatedAt
Booking  id, userId → User, eventId → Event, tickets, totalPrice, priceAtBooking,
         bookedAt, status ('CONFIRMED' | 'CANCELLED'), cancelledAt (nullable)
```

How does someone become admin? Seed one admin from env vars via a seed script (document it in README). Registration always creates `USER`.

## 5. Environment

`.env.example` (committed, no real secrets):
```
DATABASE_URL=mysql://root:password@localhost:3306/tickets
TEST_DATABASE_URL=mysql://root:password@localhost:3306/tickets_test
JWT_SECRET=change-me
JWT_EXPIRES_IN=1d
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-me
PORT=4000
```
**Database: MySQL 8.4 (LTS).** Run it locally (MySQL installer, XAMPP/WAMP, or Docker: `docker run --name tickets-mysql -e MYSQL_ROOT_PASSWORD=password -e MYSQL_DATABASE=tickets -p 3306:3306 -d mysql:8.4`).
Create a second empty database called `tickets_test` for the automated tests.

Hosting for the optional live demo (checked Dec 2026 — free tiers change, re-check before relying on one):
- **Aiven's free MySQL is retired** (no new free services since 6 Nov 2026; remaining ones are deleted 21 Dec 2026). Do NOT plan on it.
- Options that were reported free: **TiDB Cloud Starter** (MySQL-compatible), **Railway** (about $5/month usage credit). Local MySQL is always free for development.

**MySQL notes for a junior (what is different from PostgreSQL):**
- No `RETURNING`; read the row again after writing, or use the affected-row count.
- Store all times in UTC (`DateTime` in Prisma). Set the connection time zone to UTC.
- Use InnoDB (default) so transactions and row locks work. Never use MyISAM.
- Case sensitivity: MySQL text comparisons are usually case-insensitive. Decide whether `MAR-27` and `mar-27` are the same event code, and normalise codes (e.g. uppercase) in the service so the unique rule is predictable.
- Atomic seat update works the same: `UPDATE Event SET seatsAvailable = seatsAvailable - ? WHERE id = ? AND seatsAvailable >= ?`; if 0 rows changed, there were not enough seats.

## 6. Quality gates before every commit

1. `npm test` green (backend and frontend as relevant)
2. `npm run lint` and `npx tsc --noEmit` clean
3. No leftover `console.log`, no commented-out code
4. Commit message follows `.gitmessage` and has the co-author trailer if AI helped

## 7. Session routine (for the developer and the agent)

**Start:** read `AGENTS.md`, pick ONE task from the build order, restate it, list tests to write.
**During:** RED → GREEN → REFACTOR, commit each step.
**End:** teaching summary, update `docs/INTERVIEW_PREP.md` + `docs/AI_USAGE_LOG.md`, **export chat to `prompts/` unedited**, `git status` clean.
