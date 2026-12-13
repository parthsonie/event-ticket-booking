# PLAN_checkout.md — Cart, Checkout, Coupons & Simulated Payment

> Phase 1 Architecture & Build Plan. No code is written until the developer confirms the decisions in §4.

---

## 1. Architecture Proposal (Junior-Friendly)

### 1.1 Cart (Client-Side vs Server-Side Trade-Off)
- **Chosen:** Client-side `CartContext` persisted in `localStorage` per user (`encore_cart_<userId>`), storing only `[{ eventId, tickets }]` (plus display metadata refreshed from `/api/events`). Cleared on logout.
- **Why:** Zero extra DB writes when users browse or tweak quantities; duplicate event lines are merged automatically (`eventId` unique in cart). At checkout (`POST /api/checkout`), the server **ignores client prices/totals** and re-validates every item against MySQL (`startsAt`, `seatsAvailable`, current `ticketPrice`).
- **Alternative evaluated:** Server-side `CartItem` table — useful for cross-device sync, but adds extra CRUD endpoints and DB round-trips for every `+`/`-` click.

### 1.2 Checkout, Seat Holds & Lazy Expiry
- **`POST /api/checkout`**:
  1. First runs `releaseExpiredHolds(now)` inside a transaction (or before reserving) so any expired `ACTIVE` holds return their seats to `Event.seatsAvailable` and transition to `EXPIRED` (and their `PENDING_PAYMENT` order becomes `EXPIRED`).
  2. Merges duplicate `eventId` rows, verifies each event exists (`404`) and `startsAt > now` (`409`).
  3. Atomically decrements `Event.seatsAvailable` (`WHERE id = ? AND seatsAvailable >= tickets`) for every item inside one `prisma.$transaction`, creating `SeatHold` (`ACTIVE`, `expiresAt = now + HOLD_MINUTES`).
  4. Validates optional `couponCode` on the server (never trusts client discount/total), calculates `subtotal`, `discountAmount`, and `grandTotal` in integer **paise**.
  5. Resolves attendee details:
     - `SELF`: loads `name`, `email`, `phone` from the authenticated `User` row (asks for `phone` only if `User.phone` is null, and optionally saves it to `User.phone`).
     - `OTHER`: validates `attendeeName`, `attendeeEmail`, `attendeePhone`.
  6. Creates `Order` (`PENDING_PAYMENT`) + `OrderItem`s (with `priceAtCheckout` snapshot).

### 1.3 Payment & Idempotency (`PaymentProvider` Strategy Pattern)
- **`PaymentProvider` interface** (`processPayment({ order, method, payload })`) with `MockPaymentProvider`:
  - Supports modes: `UPI`, `CARD`, `NETBANKING`, `WALLET`.
  - Never receives, logs, or stores raw card numbers, CVVs, or UPI PINs — client validates format (Luhn, expiry, CVV) and sends only `{ mode, last4?, vpaMasked?, bankCode?, walletName?, simulateOutcome? }`.
- **`POST /api/orders/:id/pay`** (with `idempotencyKey`):
  1. Checks if a `Payment` with the same `idempotencyKey` already exists for this order → returns the existing result without double-charging or creating duplicate bookings!
  2. Verifies ownership (`order.userId === req.user.userId`, else `403`), not expired (`expiresAt > now`, else `409` + release holds), and `status === "PENDING_PAYMENT"`.
  3. Calls `paymentProvider.processPayment(...)`:
     - **`SUCCESS`**: In one `prisma.$transaction`: marks `Payment` `SUCCEEDED`, marks `Order` `PAID`, marks `SeatHold`s `CONSUMED`, creates `Booking` rows (`status: "CONFIRMED"`, `priceAtBooking`, `totalPrice`, `orderId`, attendee snapshot) reusing shared booking creation logic, and records `CouponRedemption` if a coupon was applied.
     - **`FAILED`**: Marks `Payment` `FAILED`, marks `Order` `FAILED`, and atomically releases `SeatHold`s back to `Event.seatsAvailable`.
     - **`PENDING`**: Marks `Payment` `PENDING`; client polls `GET /api/orders/:id/payment-status` which resolves the mock pending payment on check.

### 1.4 Cancellation & Refunds
- Existing `POST /api/bookings/:id/cancel` rules remain identical (owner only, before `startsAt`, marks `CANCELLED`, returns seats, cannot cancel twice).
- If the cancelled booking has an `orderId` (came from checkout), we also create a mock `Refund` record (`amount = booking.totalPrice`, `status = "PROCESSED"`) inside the same cancellation transaction. Coupon redemptions remain recorded as used (not re-issued) unless configured otherwise.

---

## 2. Data Model Changes (`prisma/schema.prisma`)

```text
User (+):       phone String?
Booking (+):    orderId Int? -> Order, attendeeName String?, attendeeEmail String?, attendeePhone String?, bookedFor String? ('SELF'|'OTHER')

Order:          id, userId -> User, status ('PENDING_PAYMENT'|'PAID'|'FAILED'|'EXPIRED'),
                subtotal Int, discountAmount Int, grandTotal Int,
                couponId Int? -> Coupon, couponCodeSnapshot String?,
                bookedFor ('SELF'|'OTHER'), attendeeName, attendeeEmail, attendeePhone,
                expiresAt DateTime, createdAt, updatedAt
OrderItem:      id, orderId -> Order, eventId -> Event, tickets Int, priceAtCheckout Int, lineTotal Int
SeatHold:       id, orderId -> Order, eventId -> Event, tickets Int, status ('ACTIVE'|'CONSUMED'|'RELEASED'|'EXPIRED'), expiresAt DateTime
Payment:        id, orderId -> Order, idempotencyKey String @unique, mode ('UPI'|'CARD'|'NETBANKING'|'WALLET'),
                status ('PENDING'|'SUCCEEDED'|'FAILED'), amount Int, maskedDetail String?, failureReason String?, createdAt
Refund:         id, bookingId Int @unique -> Booking, orderId -> Order, amount Int, status ('PROCESSED'), createdAt
Coupon:         id, code String @unique, type ('PERCENT'|'FLAT'), value Int, maxDiscount Int?,
                minOrderAmount Int @default(0), validFrom DateTime, validTo DateTime,
                totalUsageLimit Int?, perUserLimit Int @default(1),
                applicableCategories String?, active Boolean @default(true), createdAt
CouponRedemption: id, couponId -> Coupon, userId -> User, orderId Int @unique -> Order, redeemedAt DateTime
```

---

## 3. API List

| Method & Path | Auth | Request | Response / Errors |
|---|---|---|---|
| `POST /api/coupons/validate` | User | `{ code, items: [{ eventId, tickets }] }` | `200 { coupon, subtotal, discountAmount, grandTotal }` / `400`, `404`, `409`, `429` |
| `POST /api/checkout` | User | `{ items, bookedFor, attendee?, couponCode?, savePhone? }` | `201 { order }` / `400`, `404`, `409` |
| `GET /api/orders/:id` | Owner | — | `200 { order }` (receipt DTO) / `403`, `404` |
| `POST /api/orders/:id/pay` | Owner | `{ idempotencyKey, mode, details, simulateOutcome? }` | `200 { order, payment, bookings }` / `402`/`409`, `403`, `404` |
| `GET /api/orders/:id/payment-status` | Owner | — | `200 { order, payment, bookings }` |
| `GET /api/admin/coupons` | Admin | — | `200 { coupons }` |
| `POST /api/admin/coupons` | Admin | `{ code, type, value, ... }` | `201 { coupon }` / `409` |
| `PATCH /api/admin/coupons/:id` | Admin | `{ active?, ... }` | `200 { coupon }` / `404` |

### Order & Payment State Diagram
```text
Order:   PENDING_PAYMENT ──(pay: SUCCESS)──► PAID (Bookings CONFIRMED, Holds CONSUMED)
                │
                ├──(pay: FAILED)───────────► FAILED (Holds RELEASED, seats returned)
                │
                └──(expiresAt <= now)──────► EXPIRED (Holds EXPIRED, seats returned)
```

### Existing Business Rules (`B1`–`B9`) Preservation
- `POST /api/events/:id/book` stays untouched (`BookingService.bookTickets`).
- `Booking.status` stays strictly `CONFIRMED | CANCELLED`.
- `B1`–`B9` continue passing all 45 existing backend tests.

---

## 4. Coupon Rules
- `code` unique & case-insensitive (normalized uppercase).
- `type`: `PERCENT` (`Math.round((subtotal * value) / 100)`, capped at `maxDiscount` if set) or `FLAT` (paise).
- One coupon per order; `discountAmount <= subtotal`; `grandTotal >= 0`.
- Usage (`totalUsageLimit`, `perUserLimit`) counted **only** via `CouponRedemption` when `Order` becomes `PAID`.
- Clear error codes: `COUPON_NOT_FOUND`, `COUPON_INACTIVE`, `COUPON_NOT_YET_VALID`, `COUPON_EXPIRED`, `COUPON_NOT_APPLICABLE`, `COUPON_MIN_ORDER_NOT_MET`, `COUPON_USAGE_LIMIT_REACHED`, `COUPON_USER_LIMIT_REACHED`.
- Rate-limit repeated invalid coupon attempts per user/IP (`429 TOO_MANY_REQUESTS`).
- Seed 3 demo coupons (e.g. `ENCORE10` 10% off up to ₹300, `FLAT200` ₹200 off orders ≥ ₹1,000, `JAZZ50` ₹500 off concerts).

---

## 5. Build Phases (TDD Order)
1. **Phase 2A — Schema & Coupons Backend** (Prisma migration, `CouponService`, rate-limit, admin coupon CRUD, seed 3 coupons).
2. **Phase 2B — Seat Holds & Checkout Order Creation** (`CheckoutService`, atomic `SeatHold`s, lazy expiry release, `SELF`/`OTHER` attendee, concurrency tests).
3. **Phase 2C — Mock Payment Provider, Pay & Receipt Endpoints** (`PaymentProvider` Strategy, idempotency key, transactional `Booking` creation, mock `Refund` on cancel).
4. **Phase 2D — Cart UI & Entry Points** (`CartContext`, `Navbar` bouncing ticket cart badge, `CartDrawer`, `TicketCard` "Add to cart" integration).
5. **Phase 2E — Checkout Stepper UI** (`CheckoutPage`: Stepper ribbon, Details `SELF`/`OTHER`, Bill thermal receipt + Privacy Policy page/modal + disabled Proceed checkbox, Coupon stub).
6. **Phase 2F — Payment & Confirmation UI + Admin Coupons** (UPI/Card/NetBanking/Wallet tiles, Luhn/expiry/CVV client validation, "Demo mode" banner, success ticket print + confetti, Admin Coupons backstage tab).
7. **Phase 2G — Polish, Docs & QA** (Responsive 360/768/1280, `REQUIREMENTS.md`, `DEVELOPMENT.md`, `INTERVIEW_PREP.md`, `AI_USAGE_LOG.md`, `README.md` + screenshots).

---

## 6. Decisions to Confirm Before Coding (§1D)
Please confirm or adjust these 8 defaults:
1. **Cart storage:** Client-side (`localStorage` per user) + server re-validation at checkout? *(Default: Yes)*
2. **Seat-hold duration:** `10` minutes before expiry? *(Default: 10 min)*
3. **Convenience fee / taxes on bill:** None (subtotal − coupon = grand total)? *(Default: None)*
4. **Refund on cancelling a paid booking:** Create a mock `Refund` record (`PROCESSED`) and return seats, without re-issuing the coupon? *(Default: Yes)*
5. **Coupon stacking & max tickets per order:** 1 coupon per order; max `10` tickets per event line? *(Default: 1 coupon, max 10 tickets/line)*
6. **Mock gateway outcome control:** Both magic test inputs (e.g., UPI `fail@upi` / `pending@upi`, card ending `0002` fail / `0003` pending) **and** a dev-only quick-outcome selector? *(Default: Magic test values + dev selector)*
7. **Phone format:** 10-digit Indian mobile (`^[6-9]\d{9}$`, optional `+91` prefix stripped/normalized)? *(Default: Yes)*
8. **Privacy policy:** Dedicated `/privacy` route + modal preview with clearly marked demo sample text? *(Default: Yes)*
