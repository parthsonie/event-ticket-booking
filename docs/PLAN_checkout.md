# PLAN_checkout.md — Cart, Checkout, Coupons & Payment-Method Selection (Simplified Scope)

> Updated Phase 1 Plan. **No payment gateway, no mock gateway, no `/pay`, no seat holds, and no refunds.**
> Flow: **validate cart → apply coupon → create Order + confirmed Bookings in one transaction → show confirmation.**

---

## 1. Architecture Proposal (Junior-Friendly)

### 1.1 Cart
- Client-side `CartContext` persisted in `localStorage` per user (`encore_cart_<userId>`), storing `[{ eventId, tickets }]` (duplicate `eventId` rows merged, cleared on logout).
- At checkout (`POST /api/checkout`), the server **ignores client totals/prices** and re-validates every item against MySQL (`startsAt > now`, `seatsAvailable >= tickets`, current `Event.ticketPrice`).

### 1.2 Single-Step Transactional Checkout (`POST /api/checkout`)
1. Merges duplicate `eventId` items and enforces `1 <= tickets <= 10` per event.
2. Loads each `Event` from MySQL (`404` if missing, `409` if `startsAt <= now`), computes `subtotal` & `categories`.
3. Validates optional `couponCode` server-side via `CouponService` (`discountAmount`, `grandTotal >= 0`).
4. Resolves attendee details:
   - `SELF`: server reads `name`, `email`, `phone` from the authenticated `User` (asks for `phone` only if `User.phone` is null, optionally saving it).
   - `OTHER`: validates `attendeeName`, `attendeeEmail`, `attendeePhone` (10-digit Indian mobile, optional `+91` normalized).
5. Validates `paymentMethod` via Zod (`PHONEPE | PAYTM | GOOGLE_PAY | UPI | CARD | NET_BANKING | CASH`).
6. Inside **one `prisma.$transaction`**:
   - Atomically decrements `Event.seatsAvailable` (`WHERE id = ? AND seatsAvailable >= tickets`, sorted by `eventId` to prevent deadlocks).
   - Creates `Order` (`status: "CONFIRMED"`, `paymentMethod`, `subtotal`, `discountAmount`, `grandTotal`, attendee snapshot) + `OrderItem`s (`priceAtCheckout` snapshot).
   - Creates `Booking` rows (`status: "CONFIRMED"`, `priceAtBooking`, `totalPrice`, `orderId`, attendee snapshot).
   - Records `CouponRedemption` if a coupon was applied.

### 1.3 Cancellation
- Existing `POST /api/bookings/:id/cancel` rules remain identical (`CONFIRMED` → `CANCELLED`, owner only, before `startsAt`, returns seats, cannot cancel twice). No refund table or refund logic needed.

---

## 2. Simplified Data Model (`prisma/schema.prisma`)

```text
User (+):         phone String?
Booking (+):      orderId Int? -> Order, attendeeName String?, attendeeEmail String?, attendeePhone String?, bookedFor String? ('SELF'|'OTHER')

Order:            id, userId -> User, status ('CONFIRMED'), paymentMethod ('PHONEPE'|'PAYTM'|'GOOGLE_PAY'|'UPI'|'CARD'|'NET_BANKING'|'CASH'),
                  subtotal Int, discountAmount Int, grandTotal Int,
                  couponId Int? -> Coupon, couponCodeSnapshot String?,
                  bookedFor ('SELF'|'OTHER'), attendeeName, attendeeEmail, attendeePhone,
                  createdAt
OrderItem:        id, orderId -> Order, eventId -> Event, tickets Int, priceAtCheckout Int, lineTotal Int
Coupon:           id, code String @unique, type ('PERCENT'|'FLAT'), value Int, maxDiscount Int?,
                  minOrderAmount Int @default(0), validFrom DateTime, validTo DateTime,
                  totalUsageLimit Int?, perUserLimit Int @default(1),
                  applicableCategories String?, active Boolean @default(true), createdAt
CouponRedemption: id, couponId -> Coupon, userId -> User, orderId Int @unique -> Order, redeemedAt DateTime
```
*(Removed: `SeatHold`, `Payment`, `Refund`, `OrderStatus`, `SeatHoldStatus`, `PaymentStatus`.)*

---

## 3. Simplified API List

| Method & Path | Auth | Request | Response / Errors |
|---|---|---|---|
| `POST /api/coupons/validate` | User | `{ code, items: [{ eventId, tickets }] }` | `200 { coupon, subtotal, discountAmount, grandTotal }` / `400`, `404`, `409`, `429` |
| `POST /api/checkout` | User | `{ items, bookedFor, attendee?, couponCode?, savePhone?, paymentMethod }` | `201 { order, bookings }` / `400`, `404`, `409` |
| `GET /api/orders/:id` | Owner | — | `200 { order }` (receipt DTO) / `403`, `404` |
| `GET /api/admin/coupons` | Admin | — | `200 { coupons }` |
| `POST /api/admin/coupons` | Admin | `{ code, type, value, ... }` | `201 { coupon }` / `409` |
| `PATCH /api/admin/coupons/:id` | Admin | `{ active?, ... }` | `200 { coupon }` / `404` |

### Simplified Checkout State Flow
```text
Cart (client) ──► Details (SELF/OTHER) ──► Bill (+ Coupon + Privacy) ──► Payment Method Tile
                                                                                │
                                                           POST /api/checkout   ▼
                                               [1 DB Transaction: seats + Order + Bookings + Coupon]
                                                                                │
                                                                                ▼
                                                                     Confirmation (Printed Tickets)
```

---

## 4. Simplified Build Phases (TDD)
1. **Cleanup & Schema Alignment**: Remove unused `MockPaymentProvider`, `PaymentService`, `paymentController`, `/pay` & `/payment-status` routes, `SeatHold`, `Payment`, and `Refund` models; add `paymentMethod` to `Order`; update `checkout.integration.test.js` for single-step `POST /api/checkout` (`201 { order, bookings }`).
2. **Cart UI & Entry Points**: `CartContext` (`localStorage` per user, merge, clamp, clear on logout), `Navbar` ticket cart button with bouncing badge, `CartDrawer`, `TicketCard` "Add to cart" button.
3. **Checkout Stepper UI**: `CheckoutPage` (`Cart -> Details -> Bill -> Payment -> Confirmation`), `SELF`/`OTHER` selector, thermal receipt Bill + Coupon promo stub + Privacy Policy modal/page (`/privacy`) + disabled Proceed checkbox.
4. **Payment-Method Selection & Confirmation UI + Admin Coupons**: 7 neutral payment-method tiles (`PHONEPE`, `PAYTM`, `GOOGLE_PAY`, `UPI`, `CARD`, `NET_BANKING`, `CASH`), short info line, "Demo project, no real payment is taken" note, "Confirm booking" button, printed ticket confirmation screen, and Admin Coupons backstage section.
5. **Polish & QA**: Responsive `360/768/1280px`, Playbill + After Hours themes, update `REQUIREMENTS.md`, `DEVELOPMENT.md`, `INTERVIEW_PREP.md`, `AI_USAGE_LOG.md`, `README.md`.
