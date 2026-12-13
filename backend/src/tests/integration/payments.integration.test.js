import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { createApp } from "../../app.js";
import { createTestPrisma, resetDatabase } from "../helpers/testDb.js";

const TEST_SECRET = "integration-test-secret";

function signToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, TEST_SECRET, { expiresIn: "1h" });
}

describe("Payments & Refunds API integration (MySQL)", () => {
  let prisma;
  let app;
  let user1Token;
  let user2Token;
  let event;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = createApp({ prisma, jwtSecret: TEST_SECRET, jwtExpiresIn: "1d" });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const passwordHash = await bcrypt.hash("Password123!", 10);

    const user1 = await prisma.user.create({
      data: { name: "Priya", email: "priya@test.com", phone: "9876543210", passwordHash, role: "USER" },
    });
    const user2 = await prisma.user.create({
      data: { name: "Rohan", email: "rohan@test.com", phone: "9876543211", passwordHash, role: "USER" },
    });

    user1Token = signToken(user1);
    user2Token = signToken(user2);

    event = await prisma.event.create({
      data: {
        eventCode: "PAY-1",
        name: "Jazz Gala",
        venue: "Mumbai Hall",
        category: "concert",
        startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 100000, // ₹1,000
        seatsAvailable: 10,
      },
    });

    await prisma.coupon.create({
      data: {
        code: "ENCORE10",
        type: "PERCENT",
        value: 10,
        maxDiscount: 50000,
        minOrderAmount: 0,
        validFrom: new Date(Date.now() - 24 * 60 * 60 * 1000),
        validTo: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        perUserLimit: 1,
        active: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function createPendingOrder(token = user1Token, couponCode = "ENCORE10") {
    const res = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${token}`)
      .send({
        items: [{ eventId: event.id, tickets: 2 }],
        bookedFor: "SELF",
        couponCode,
      });
    return res.body.order;
  }

  it("POST /api/orders/:id/pay succeeds, creates CONFIRMED bookings, consumes holds, and records coupon redemption", async () => {
    const order = await createPendingOrder();

    const payRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        idempotencyKey: "key-success-1",
        mode: "UPI",
        maskedDetail: "priya@okaxis",
      });

    expect(payRes.status).toBe(200);
    expect(payRes.body.order.status).toBe("PAID");
    expect(payRes.body.payment.status).toBe("SUCCEEDED");
    expect(payRes.body.bookings).toHaveLength(1);
    expect(payRes.body.bookings[0].status).toBe("CONFIRMED");
    expect(payRes.body.bookings[0].attendeeName).toBe("Priya");

    const redemptions = await prisma.couponRedemption.count();
    expect(redemptions).toBe(1);
  });

  it("is idempotent on duplicate idempotencyKey without creating duplicate bookings", async () => {
    const order = await createPendingOrder(user1Token, null);

    const first = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ idempotencyKey: "idem-123", mode: "CARD", maskedDetail: "**** 4242" });

    const second = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ idempotencyKey: "idem-123", mode: "CARD", maskedDetail: "**** 4242" });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.bookings).toHaveLength(1);

    const totalBookings = await prisma.booking.count({ where: { orderId: order.id } });
    expect(totalBookings).toBe(1);
  });

  it("releases held seats back to Event when payment FAILS", async () => {
    const order = await createPendingOrder(user1Token, null);

    const failRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        idempotencyKey: "key-fail-1",
        mode: "UPI",
        maskedDetail: "fail@upi",
      });

    expect(failRes.status).toBe(402);
    const updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    expect(updatedOrder.status).toBe("FAILED");

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent.seatsAvailable).toBe(10);
  });

  it("handles PENDING payment and resolves via GET /api/orders/:id/payment-status", async () => {
    const order = await createPendingOrder(user1Token, null);

    const pendingRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        idempotencyKey: "key-pending-1",
        mode: "UPI",
        maskedDetail: "pending@upi",
      });

    expect(pendingRes.status).toBe(202);
    expect(pendingRes.body.payment.status).toBe("PENDING");

    const pollRes = await request(app)
      .get(`/api/orders/${order.id}/payment-status`)
      .set("Authorization", `Bearer ${user1Token}`);

    expect(pollRes.status).toBe(200);
    expect(pollRes.body.order.status).toBe("PAID");
    expect(pollRes.body.bookings).toHaveLength(1);
  });

  it("blocks paying another user's order (403) and expired orders (409)", async () => {
    const order = await createPendingOrder(user1Token, null);

    const otherRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user2Token}`)
      .send({ idempotencyKey: "key-other", mode: "WALLET", maskedDetail: "Demo Wallet" });
    expect(otherRes.status).toBe(403);

    // Expire the order in DB
    await prisma.order.update({
      where: { id: order.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await prisma.seatHold.updateMany({
      where: { orderId: order.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const expiredRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ idempotencyKey: "key-expired", mode: "WALLET", maskedDetail: "Demo Wallet" });
    expect(expiredRes.status).toBe(409);
  });

  it("creates a mock Refund record when cancelling a paid checkout booking", async () => {
    const order = await createPendingOrder(user1Token, null);
    const payRes = await request(app)
      .post(`/api/orders/${order.id}/pay`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ idempotencyKey: "key-refund-1", mode: "NETBANKING", maskedDetail: "HDFC Demo" });

    const bookingId = payRes.body.bookings[0].id;
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${user1Token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe("CANCELLED");

    const refund = await prisma.refund.findUnique({ where: { bookingId } });
    expect(refund).not.toBeNull();
    expect(refund.amount).toBe(200000);
    expect(refund.status).toBe("PROCESSED");
  });
});
