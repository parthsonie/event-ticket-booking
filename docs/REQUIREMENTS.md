# REQUIREMENTS.md — Traceable checklist from the assessment PDF

Source: *TDD Kata: Event Ticket Booking System* (Incubyte). Tick a box only when the feature **and its test** exist.

## A. Backend API

**Stack:** Node.js/TypeScript (Express) ✔ chosen · real database (no in-memory) · JWT auth.

| # | Requirement | Done | Test file |
|---|---|---|---|
| A1 | `POST /api/auth/register` | ☑ | `unit/authService.test.js`, `integration/auth.integration.test.js` |
| A2 | `POST /api/auth/login` (returns JWT) | ☑ | `unit/authService.test.js`, `integration/auth.integration.test.js` |
| A3 | `POST /api/events` (admin) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A4 | `GET /api/events` (upcoming events) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A5 | `GET /api/events/search` (name, venue, category, date range, price range) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A6 | `PUT /api/events/:id` (admin) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A7 | `DELETE /api/events/:id` (admin) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A8 | `POST /api/events/:id/book` body `{ "tickets": n }` | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| A9 | `POST /api/events/:id/add-seats` body `{ "seats": n }` (admin) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| A10 | `GET /api/bookings/me` | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| A11 | `POST /api/bookings/:id/cancel` (owner only) | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| A12 | Event fields: unique ID, event code, name, venue, category (concert/conference/sports/theatre…), date+time, ticket price, seats available | ☑ | `prisma/schema.prisma`, `integration/events.integration.test.js` |
| A13 | Protected routes require a valid token | ☑ | `unit/authMiddleware.test.js`, `integration/events.integration.test.js` |

## B. Business rules

| # | Rule | Done | Test |
|---|---|---|---|
| B1 | Event code unique — create AND update rejected with a clear error | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |
| B2 | Tickets = whole number ≥ 1 and ≤ seats available; invalid → clear error, seats unchanged | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B3 | Past / already-started events cannot be booked | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B4 | Booking stores: user, event, tickets, total price (price at booking × tickets), booking date-time, status (confirmed/cancelled) | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B5 | Only the booking owner can cancel | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B6 | Cancel only before event starts | ☑ | `unit/bookingService.test.js` |
| B7 | Cancel marks cancelled and returns tickets to seats | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B8 | A booking cannot be cancelled twice | ☑ | `unit/bookingService.test.js`, `integration/bookings.integration.test.js` |
| B9 | Add-seats increases seats available (admin only) | ☑ | `unit/eventService.test.js`, `integration/events.integration.test.js` |

## C. Frontend (HTML5, CSS3, Tailwind, React — SPA)

| # | Requirement | Done |
|---|---|---|
| C1 | Registration form | ☑ |
| C2 | Login form | ☑ |
| C3 | Dashboard/home listing upcoming events | ☑ |
| C4 | Search and filter events | ☑ |
| C5 | "Book" button per event with ticket-count chooser | ☑ |
| C6 | Book button disabled when sold out or already started | ☑ |
| C7 | "My Bookings" page | ☑ |
| C8 | "Cancel" button only on cancellable bookings | ☑ |
| C9 | Admin UI: add, update, delete events | ☑ |
| C10 | Admin UI: add seats | ☑ |
| C11 | Visually appealing, responsive, great UX (follow `DESIGN.md`) | ☑ |

## D. Process

| # | Requirement | Done |
|---|---|---|
| D1 | Tests written before code; visible Red-Green-Refactor in commits | ☐ |
| D2 | High, meaningful test coverage | ☐ |
| D3 | Clean code, SOLID, meaningful comments and names | ☐ |
| D4 | Frequent, descriptive commits | ☐ |
| D5 | Co-author trailer on every AI-assisted commit | ☐ |
| D6 | Fresh repo; first commit dated after receiving the assessment; nothing reused from earlier Incubyte katas | ☐ |
| D7 | No code copied from other repos or developers | ☐ |

## E. Deliverables

| # | Item | Done |
|---|---|---|
| E1 | Public GitHub repo link OR git bundle (`git bundle create <full-name>.bundle --all`, then `git bundle verify`) | ☐ |
| E2 | README: project explanation | ☐ |
| E3 | README: setup/run instructions for backend and frontend | ☐ |
| E4 | README: screenshots of the final app | ☐ |
| E5 | README: **"My AI Usage"** section (tools, how used, reflection) | ☐ |
| E6 | README: test report with suite results | ☐ |
| E7 | `prompts/` folder at repo root with **every** AI session, raw and unedited (or public share links); credentials/personal info/local paths may be redacted | ☐ |
| E8 | (Optional) Deployed live link | ☐ |

## F. Decisions to record (ask the developer, then write the answer here)

- Language → JavaScript (Node.js + Express backend, React + Vite frontend) instead of TypeScript, for junior-friendly readability
- Delete event that has bookings → block with 409 Conflict
- How the first admin is created → seed script from env vars
- Database → MySQL 8.4 via Prisma (PDF allows any real DB; in-memory not allowed)
- Currency symbol/format → ₹, stored as integer paise
- Can a user book the same event multiple times? → yes
- Is "upcoming" = `startsAt > now`? → yes

## G. Extension Scope (Beyond the PDF — Cart, Checkout, Coupons & Payment-Method Selection)

| # | Extension Feature | Done | Test file |
|---|---|---|---|
| X1 | Per-user Cart (`CartContext`, `CartDrawer`, `Navbar` badge) | ☑ | `frontend/src/tests/Cart.test.jsx` |
| X2 | `POST /api/coupons/validate` + rate-limiting (`429`) + Admin Coupon CRUD | ☑ | `unit/couponService.test.js`, `integration/coupons.integration.test.js` |
| X3 | `POST /api/checkout` (single-transaction Order + Bookings, `SELF`/`OTHER`, `paymentMethod`) & `GET /api/orders/:id` | ☑ | `integration/checkout.integration.test.js` |
| X4 | 5-step Checkout UI (`Cart -> Details -> Bill -> Payment -> Confirmation`) + Privacy Policy | ☑ | `frontend/src/tests/Checkout.test.jsx` |
| X5 | Category-themed Ticket Cards (`concert`, `theatre`, `sports`, `conference`, `other`) + `/dev/cards` | ☑ | `frontend/src/tests/categoryThemes.test.jsx` |
