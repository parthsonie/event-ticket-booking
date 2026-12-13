# INTERVIEW_PREP.md — Explain-it-yourself notes

The agent appends here after every task. Read these out loud before the interview.
Goal: you can explain **what** you built, **why**, and **what you would improve**.

## 1. 60-second project pitch (edit once built)
"I built an event ticket booking system: a REST API in Node/TypeScript with Express and MySQL, JWT authentication, and a React + Tailwind frontend. I used TDD, so every business rule, like unique event codes and no booking of started events, began as a failing test. I used AI for ___ and wrote ___ by hand."

## 2. Architecture in one breath
Request → **route** → **controller** → **service** (business rules) → **repository** (database) → response.
- Why layers? Each file has one job, so it is easy to test and easy to change.
- Why dependency injection? Tests can pass a fake repository, no real DB needed for unit tests.

## 3. Concept cards (agent adds more as they appear)

| Concept | One-line meaning | Everyday analogy | Where in our code |
|---|---|---|---|
| TDD (Red-Green-Refactor) | Write a failing test, make it pass, then clean up | Draw the target, then shoot, then tidy the range | all commits |
| JWT | A signed pass the server gives you after login | A wristband at a festival | `middleware/authenticate` |
| Password hashing (bcrypt) | One-way scramble of passwords | Shredding a document so nobody can re-read it | `services/authService` |
| Unique constraint | The database itself refuses duplicates | A lock on the door, not just a sign | `Event.eventCode` |
| Transaction | Do several DB steps as one all-or-nothing unit | A bank transfer: both sides or neither | booking/cancel |
| Race condition | Two users act at the same moment | Two people grabbing the last seat | concurrency test |
| Price snapshot | Save the price at the time of booking | A printed receipt | `Booking.priceAtBooking` |
| Dependency injection | Hand dependencies in instead of creating them inside | Plugging in a tool rather than building it in | service constructors |
| Status codes | 400 bad input, 401 not logged in, 403 not allowed, 404 missing, 409 conflict | Different doors with different signs | error middleware |
| Data-driven theming | Store theme tokens in one config map instead of `if/else` ladders | A wardrobe rack of 5 labeled outfits | `lib/categoryThemes.js` |
| CSS custom properties | Pass `--card-accent` on an element so child SVGs/gradients adapt | A sticky note telling every helper what colour to use | `TicketCard.jsx` |
| Inline SVG motifs | Draw lightweight, token-aware patterns/shapes in code (`aria-hidden="true"`) | Stencils stamped onto paper tickets | `CategoryArt.jsx` |
| `prefers-reduced-motion` | Disable hover movement and animations for motion-sensitive users | Turning off flashing stage lights on request | `motion-reduce:` classes |
| Single-transaction checkout | Reserve seats, create `Order`, `CONFIRMED` `Booking`s, and `CouponRedemption` atomically | Checking out at a register: bag, receipt, and ticket happen together or not at all | `repositories/orderRepository.js` |
| Zero-trust server totals | Client sends `eventId` + `tickets` + `couponCode`; server computes all paise math | Checking the store's barcode scanner instead of a sticky note on the item | `services/checkoutService.js` |
| Coupon rate limiting | Block repeated invalid promo guesses with `429` after 5 failures/minute | Locking a padlock after 5 wrong combinations | `controllers/couponController.js` |

## 4. Likely questions (with short model answers)

1. **Why TDD?** It forces me to define behaviour first, gives a safety net for refactoring, and my git history shows the Red-Green-Refactor cycle.
2. **How do you stop overselling seats?** The seat decrement happens inside a DB transaction with a condition (`seats >= n`), so two simultaneous requests can't both take the last seat.
3. **How is the total price calculated?** `priceAtBooking × tickets`, saved on the booking, so later price changes don't affect old bookings.
4. **How do you protect admin routes?** The JWT carries the role; `requireAdmin` middleware returns 403 for non-admins. The UI hides admin screens too, but the backend is the real guard.
5. **Where did AI help and where did you decide?** (fill in honestly from `AI_USAGE_LOG.md`)
6. **What would you improve with more time?** Pagination, refresh tokens, payment integration, email confirmations, rate limiting, E2E tests (Playwright).
7. **What was the hardest bug?** (fill in)

## 5. Decisions log (why I chose X over Y)
- **JavaScript over TypeScript**: Chose plain JavaScript (ES Modules) for both Express backend and React frontend so every file is straightforward to read and explain without type-level syntax overhead.
- **Block event deletion when bookings exist (409)**: Chose to block deleting an event that has confirmed bookings rather than silently deleting or cancelling user tickets, to protect user records.
- **Money in integer paise (₹)**: Stored ticket prices and totals as integer paise instead of decimals to avoid floating-point rounding bugs (e.g. `0.1 + 0.2 !== 0.3`).

## 6. Things I can't explain yet (honest list)
- (add items; ask the agent to explain them until the list is empty)
