# Encore — Event Ticket Booking System

> A full-stack Event Ticket Booking System built with **Test-Driven Development (Red → Green → Refactor)**, clean layered architecture (`routes → controllers → services → repositories → MySQL`), and the **Neon Playbill** UI design system. Users can browse and filter upcoming events, book tickets with real-time seat checks, and cancel eligible bookings; Admins can create, edit, and delete events and add seats.

## Screenshots

| Login / Auth | Upcoming Events | Search & Filters |
|---|---|---|
| ![Login](docs/Screenshots/Screenshot%202026-12-11%20155948.png) | ![Events](docs/Screenshots/Screenshot%202026-12-11%20160335.png) | ![Search](docs/Screenshots/Screenshot%202026-12-11%20160543.png) |

| Booking Modal | My Bookings | Admin Panel |
|---|---|---|
| ![Booking](docs/Screenshots/Screenshot%202026-12-11%20160811.png) | ![My Bookings](docs/Screenshots/Screenshot%202026-12-11%20160848.png) | ![Admin](docs/Screenshots/Screenshot%202026-12-11%20160904.png) |

## Features
- **JWT Authentication & Roles**: Register (`USER`), Log in, Bearer token protection (`401`), and `ADMIN`-only route guards (`403`).
- **Event Management (Admin)**: Create, update, delete (blocked with `409` if confirmed bookings exist), and add seats to events.
- **Unique Event Codes**: Normalized to uppercase and enforced in both `EventService` and MySQL `@unique` constraint.
- **Upcoming Events & Search**: Lists only future events (`startsAt > now`) sorted by date, with search/filter by name, venue, category, date range, and price range.
- **Transactional Ticket Booking**: Validates whole-number ticket counts (`>= 1` and `<= seatsAvailable`), blocks past events, stores a `priceAtBooking` snapshot, and uses a MySQL transaction (`prisma.$transaction` + atomic `updateMany`) so concurrent users cannot oversell the last seat.
- **Two-Step Cancellation**: Only the booking owner can cancel before the event starts; marks `CANCELLED`, prevents double cancellation (`409`), and atomically returns seats to the event.
- **Neon Playbill UI**: Collectible Ticket cards with category stickers, 10-block `SeatMeter`, `SOLD OUT`/`STARTED`/`VOID` stamps, Playbill (light) & After Hours (dark) themes.

## Tech Stack
- **Backend**: Node.js · JavaScript (ES Modules) · Express · MySQL 8.4 · Prisma ORM · JWT (`jsonwebtoken`) · `bcrypt` · Zod · Vitest · Supertest
- **Frontend**: React · JavaScript · Vite · Tailwind CSS · React Router · Lucide Icons · Vitest · React Testing Library

## Architecture
```text
HTTP Request
   │
   ▼
routes/         (URL mapping, authenticate/requireAdmin, Zod validateBody)
   │
   ▼
controllers/    (parse req.params/body, call service, send HTTP JSON)
   │
   ▼
services/       (ALL business rules, guard clauses, typed AppErrors)
   │
   ▼
repositories/   (ALL Prisma / MySQL queries & transactions)
   │
   ▼
MySQL 8.4       (User, Event, Booking tables)
```

## Setup — Backend
1. **Prerequisites**: Node.js 20+ and MySQL 8.4.
2. Create two empty MySQL databases (`tickets` and `tickets_test`):
   ```sql
   CREATE DATABASE IF NOT EXISTS tickets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE DATABASE IF NOT EXISTS tickets_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Configure environment variables:
   ```bash
   cd backend
   cp ../.env.example .env
   # Edit .env with your MySQL username/password and JWT_SECRET
   ```
4. Install dependencies, run migrations, and seed the initial Admin user:
   ```bash
   npm install
   npx prisma migrate dev
   npm run prisma:seed
   ```
5. Start the API server (`http://localhost:4000`):
   ```bash
   npm run dev
   ```

## Setup — Frontend
1. Install dependencies and start the Vite dev server (`http://localhost:5173`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   *(Optional: set `VITE_API_URL=http://localhost:4000` in `frontend/.env` if your backend runs on a different port.)*

## API Overview

| Method & Path | Access | Description |
|---|---|---|
| `POST /api/auth/register` | Public | Register a new `USER` account |
| `POST /api/auth/login` | Public | Log in and receive a JWT |
| `GET /api/events` | Authenticated | List upcoming events sorted by date |
| `GET /api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST /api/events` | Admin | Create a new event (`409` if `eventCode` exists) |
| `PUT /api/events/:id` | Admin | Update event details |
| `DELETE /api/events/:id` | Admin | Delete event (`409` if confirmed bookings exist) |
| `POST /api/events/:id/add-seats` | Admin | Add `seats` (>= 1) to `seatsAvailable` |
| `POST /api/events/:id/book` | Authenticated | Book `{ "tickets": n }` for an upcoming event |
| `GET /api/bookings/me` | Authenticated | View the logged-in user's bookings |
| `POST /api/bookings/:id/cancel` | Owner | Cancel booking before start & return seats |

## Testing & Test Report

Run the full test suites:
```bash
# Backend unit + MySQL integration + concurrency tests + coverage
cd backend && npm run test:cov

# Frontend React Testing Library tests
cd frontend && npm test
```

### Summary Test Report
| Suite | Files | Tests | Result | Coverage |
|---|---|---|---|---|
| **Backend (Unit + MySQL Integration)** | 8 | 45 | **45 passed (100%)** | **92.09%** stmts/lines · **98.59%** services · **97.22%** functions |
| **Frontend (Vitest + RTL)** | 4 | 10 | **10 passed (100%)** | Production Vite build passes |

The full HTML coverage report is saved in [docs/test-report/backend/index.html](docs/test-report/backend/index.html).

## My AI Usage
- **Tools used:** Gemini (Antigravity coding assistant).
- **How I used them:**
  - Brainstorming the 4-layer architecture (`routes -> controllers -> services -> repositories`) and recording business-rule decisions in `docs/REQUIREMENTS.md`.
  - Writing Red -> Green -> Refactor test cases first for Auth, Events, Bookings (including the `Promise.all` MySQL concurrency test), and Frontend components (`TicketCard`, `BookingModal`, `BookingWalletCard`, `Navbar`).
  - Debugging a Vitest parallel test-file race condition on `tickets_test` (`fileParallelism: false`) and implementing transactional `updateMany` seat decrements in Prisma.
- **What I wrote or decided myself:**
  - Chose plain JavaScript (ES Modules) instead of TypeScript so I can read and explain every line clearly in an interview.
  - Confirmed all business-rule defaults (₹ stored as integer paise, `409` when deleting booked events, multiple bookings allowed per user).
  - Reviewed every step, ran every test suite, and executed every `git commit` by hand with Conventional Commits and `Co-authored-by:` trailers.
- **Reflection on impact:** Working strictly in Red -> Green steps with AI kept the codebase modular and easy to understand, while the teaching summaries and `docs/INTERVIEW_PREP.md` helped me learn why transactions, price snapshots, and guard clauses matter.
- **UI inspiration & libraries:** Built custom Neon Playbill components (`TicketCard`, `SeatMeter`, `StatusStamp`, `BookingModal`, `BookingWalletCard`) using Tailwind CSS and Lucide Icons (`lucide-react`).
- **Chat history:** Raw, unedited AI session exports are stored in the `prompts/` folder.

## Author
*(Add your full name here)*
