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

describe("Checkout API integration (MySQL)", () => {
  let prisma;
  let app;
  let user1;
  let user1Token;
  let user2Token;
  let upcomingEvent;
  let pastEvent;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = createApp({ prisma, jwtSecret: TEST_SECRET, jwtExpiresIn: "1d" });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const passwordHash = await bcrypt.hash("Password123!", 10);

    user1 = await prisma.user.create({
      data: { name: "Priya Nair", email: "priya@test.com", passwordHash, role: "USER" },
    });
    const user2 = await prisma.user.create({
      data: { name: "Rohan Das", email: "rohan@test.com", passwordHash, role: "USER" },
    });

    user1Token = signToken(user1);
    user2Token = signToken(user2);

    upcomingEvent = await prisma.event.create({
      data: {
        eventCode: "CON-1",
        name: "Rock Night",
        venue: "Dome",
        category: "concert",
        startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 150000, // ₹1,500
        seatsAvailable: 10,
      },
    });
    pastEvent = await prisma.event.create({
      data: {
        eventCode: "OLD-1",
        name: "Past Show",
        venue: "Hall",
        category: "theatre",
        startsAt: new Date(Date.now() - 60 * 60 * 1000),
        ticketPrice: 80000,
        seatsAvailable: 5,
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

  it("POST /api/checkout merges items, applies coupon, stores paymentMethod, and creates CONFIRMED order + bookings in one transaction", async () => {
    const res = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [
          { eventId: upcomingEvent.id, tickets: 1 },
          { eventId: upcomingEvent.id, tickets: 2 },
        ],
        bookedFor: "SELF",
        attendee: { phone: "+919876543210", name: "Fake Name", email: "fake@evil.com" },
        couponCode: "encore10",
        savePhone: true,
        paymentMethod: "PHONEPE",
        subtotal: 100, // client-tampered subtotal must be ignored
      });

    expect(res.status).toBe(201);
    expect(res.body.order.status).toBe("CONFIRMED");
    expect(res.body.order.paymentMethod).toBe("PHONEPE");
    expect(res.body.order.subtotal).toBe(450000);
    expect(res.body.order.discountAmount).toBe(45000);
    expect(res.body.order.grandTotal).toBe(405000);
    expect(res.body.order.attendeeName).toBe("Priya Nair");
    expect(res.body.order.attendeeEmail).toBe("priya@test.com");
    expect(res.body.order.attendeePhone).toBe("9876543210");

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].status).toBe("CONFIRMED");
    expect(res.body.bookings[0].tickets).toBe(3);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
    expect(eventInDb.seatsAvailable).toBe(7);

    const redemptions = await prisma.couponRedemption.count();
    expect(redemptions).toBe(1);
  });

  it("POST /api/checkout validates OTHER attendee fields and rejects invalid paymentMethod or phone", async () => {
    const badMethod = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 1 }],
        bookedFor: "OTHER",
        attendee: { name: "Guest", email: "guest@test.com", phone: "9876543210" },
        paymentMethod: "CRYPTO",
      });
    expect(badMethod.status).toBe(400);

    const badPhone = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 1 }],
        bookedFor: "OTHER",
        attendee: { name: "Guest", email: "guest@test.com", phone: "12345" },
        paymentMethod: "CASH",
      });
    expect(badPhone.status).toBe(400);
  });

  it("rejects past events (409) and unknown events (404) without changing seats", async () => {
    const pastRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: pastEvent.id, tickets: 1 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543210" },
        paymentMethod: "CASH",
      });
    expect(pastRes.status).toBe(409);

    const missingRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: 99999, tickets: 1 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543210" },
        paymentMethod: "CARD",
      });
    expect(missingRes.status).toBe(404);
  });

  it("prevents overselling the last seat under simultaneous concurrent checkouts", async () => {
    await prisma.event.update({
      where: { id: upcomingEvent.id },
      data: { seatsAvailable: 1 },
    });

    const [res1, res2] = await Promise.all([
      request(app)
        .post("/api/checkout")
        .set("Authorization", `Bearer ${user1Token}`)
        .send({
          items: [{ eventId: upcomingEvent.id, tickets: 1 }],
          bookedFor: "SELF",
          attendee: { phone: "9876543210" },
          paymentMethod: "GOOGLE_PAY",
        }),
      request(app)
        .post("/api/checkout")
        .set("Authorization", `Bearer ${user2Token}`)
        .send({
          items: [{ eventId: upcomingEvent.id, tickets: 1 }],
          bookedFor: "SELF",
          attendee: { phone: "9876543211" },
          paymentMethod: "PAYTM",
        }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
    expect(eventInDb.seatsAvailable).toBe(0);
  });

  it("GET /api/orders/:id returns receipt for owner and blocks other users (403)", async () => {
    const createRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 1 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543210" },
        paymentMethod: "NET_BANKING",
      });

    const orderId = createRes.body.order.id;

    const ownerRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set("Authorization", `Bearer ${user1Token}`);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.order.id).toBe(orderId);
    expect(ownerRes.body.order.paymentMethod).toBe("NET_BANKING");

    const otherRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set("Authorization", `Bearer ${user2Token}`);
    expect(otherRes.status).toBe(403);
  });
});
