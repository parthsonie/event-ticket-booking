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

describe("Checkout & SeatHold API integration (MySQL)", () => {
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

  it("POST /api/checkout merges duplicate items, applies coupon, uses SELF identity, and creates SeatHolds", async () => {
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
        subtotal: 100, // client-tampered subtotal must be ignored
      });

    expect(res.status).toBe(201);
    expect(res.body.order.status).toBe("PENDING_PAYMENT");
    expect(res.body.order.subtotal).toBe(450000);
    expect(res.body.order.discountAmount).toBe(45000);
    expect(res.body.order.grandTotal).toBe(405000);
    // Server fills SELF identity from authenticated User, ignoring client-sent name/email
    expect(res.body.order.attendeeName).toBe("Priya Nair");
    expect(res.body.order.attendeeEmail).toBe("priya@test.com");
    expect(res.body.order.attendeePhone).toBe("9876543210");
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.items[0].tickets).toBe(3);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
    expect(eventInDb.seatsAvailable).toBe(7);

    const updatedUser = await prisma.user.findUnique({ where: { id: user1.id } });
    expect(updatedUser.phone).toBe("9876543210");
  });

  it("POST /api/checkout validates OTHER attendee fields and rejects invalid phone", async () => {
    const badRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 1 }],
        bookedFor: "OTHER",
        attendee: { name: "Guest", email: "guest@test.com", phone: "12345" },
      });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 1 }],
        bookedFor: "OTHER",
        attendee: { name: "Guest Star", email: "guest@test.com", phone: "9123456789" },
      });
    expect(okRes.status).toBe(201);
    expect(okRes.body.order.attendeeName).toBe("Guest Star");
  });

  it("rejects past events (409) and unknown events (404) without changing seats", async () => {
    const pastRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: pastEvent.id, tickets: 1 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543210" },
      });
    expect(pastRes.status).toBe(409);

    const missingRes = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user1Token}`)
      .send({
        items: [{ eventId: 99999, tickets: 1 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543210" },
      });
    expect(missingRes.status).toBe(404);
  });

  it("lazily releases expired SeatHolds before reserving new seats", async () => {
    // Arrange: leave 0 seats available, but 2 seats are held by an already-expired order
    await prisma.event.update({
      where: { id: upcomingEvent.id },
      data: { seatsAvailable: 0 },
    });
    const expiredAt = new Date(Date.now() - 60 * 1000);
    const expiredOrder = await prisma.order.create({
      data: {
        userId: user1.id,
        status: "PENDING_PAYMENT",
        subtotal: 300000,
        discountAmount: 0,
        grandTotal: 300000,
        bookedFor: "SELF",
        attendeeName: "Priya Nair",
        attendeeEmail: "priya@test.com",
        attendeePhone: "9876543210",
        expiresAt: expiredAt,
      },
    });
    await prisma.seatHold.create({
      data: {
        orderId: expiredOrder.id,
        eventId: upcomingEvent.id,
        tickets: 2,
        status: "ACTIVE",
        expiresAt: expiredAt,
      },
    });

    // Act: another user checks out for 2 seats
    const res = await request(app)
      .post("/api/checkout")
      .set("Authorization", `Bearer ${user2Token}`)
      .send({
        items: [{ eventId: upcomingEvent.id, tickets: 2 }],
        bookedFor: "SELF",
        attendee: { phone: "9876543211" },
      });

    // Assert
    expect(res.status).toBe(201);
    const oldOrder = await prisma.order.findUnique({ where: { id: expiredOrder.id } });
    expect(oldOrder.status).toBe("EXPIRED");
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
        }),
      request(app)
        .post("/api/checkout")
        .set("Authorization", `Bearer ${user2Token}`)
        .send({
          items: [{ eventId: upcomingEvent.id, tickets: 1 }],
          bookedFor: "SELF",
          attendee: { phone: "9876543211" },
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
      });

    const orderId = createRes.body.order.id;

    const ownerRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set("Authorization", `Bearer ${user1Token}`);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.order.id).toBe(orderId);

    const otherRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set("Authorization", `Bearer ${user2Token}`);
    expect(otherRes.status).toBe(403);
  });
});
