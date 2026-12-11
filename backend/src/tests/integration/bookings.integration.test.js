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

describe("Bookings API integration (MySQL)", () => {
  let prisma;
  let app;
  let user1Token;
  let user2Token;
  let user1Id;
  let upcomingEventId;
  let pastEventId;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = createApp({
      prisma,
      jwtSecret: TEST_SECRET,
      jwtExpiresIn: "1d",
    });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    const passwordHash = await bcrypt.hash("Password123!", 10);

    const user1 = await prisma.user.create({
      data: { name: "User One", email: "u1@test.com", passwordHash, role: "USER" },
    });
    const user2 = await prisma.user.create({
      data: { name: "User Two", email: "u2@test.com", passwordHash, role: "USER" },
    });

    user1Id = user1.id;
    user1Token = signToken(user1);
    user2Token = signToken(user2);

    const upcoming = await prisma.event.create({
      data: {
        eventCode: "ROCK-1",
        name: "Rock Live",
        venue: "Mumbai Dome",
        category: "concert",
        startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 150000,
        seatsAvailable: 10,
      },
    });
    const past = await prisma.event.create({
      data: {
        eventCode: "PAST-1",
        name: "Old Show",
        venue: "Old Hall",
        category: "theatre",
        startsAt: new Date(Date.now() - 60 * 60 * 1000),
        ticketPrice: 50000,
        seatsAvailable: 5,
      },
    });

    upcomingEventId = upcoming.id;
    pastEventId = past.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("POST /api/events/:id/book books tickets, saves totalPrice, and decreases seats in MySQL", async () => {
    const res = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking.status).toBe("CONFIRMED");
    expect(res.body.booking.tickets).toBe(3);
    expect(res.body.booking.totalPrice).toBe(450000);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(eventInDb.seatsAvailable).toBe(7);
  });

  it("rejects invalid ticket counts (400) and past events (409) without changing seats", async () => {
    const badRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ tickets: 0 });
    expect(badRes.status).toBe(400);

    const pastRes = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(409);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(eventInDb.seatsAvailable).toBe(10);
  });

  it("GET /api/bookings/me returns only the logged-in user's bookings", async () => {
    await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ tickets: 2 });

    await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${user2Token}`)
      .send({ tickets: 1 });

    const res = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].userId).toBe(user1Id);
    expect(res.body.bookings[0].event.eventCode).toBe("ROCK-1");
  });

  it("POST /api/bookings/:id/cancel returns seats for owner, blocks non-owner (403) and double cancel (409)", async () => {
    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set("Authorization", `Bearer ${user1Token}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.booking.id;

    // Non-owner blocked
    const otherRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${user2Token}`);
    expect(otherRes.status).toBe(403);

    // Owner cancels
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe("CANCELLED");

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(eventInDb.seatsAvailable).toBe(10);

    // Second cancel blocked
    const secondRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${user1Token}`);
    expect(secondRes.status).toBe(409);
  });

  it("prevents overselling the last seat under simultaneous concurrent requests", async () => {
    // Arrange — set event to exactly 1 seat remaining
    await prisma.event.update({
      where: { id: upcomingEventId },
      data: { seatsAvailable: 1 },
    });

    // Act — two users race for the last seat at the exact same time
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set("Authorization", `Bearer ${user1Token}`)
        .send({ tickets: 1 }),
      request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set("Authorization", `Bearer ${user2Token}`)
        .send({ tickets: 1 }),
    ]);

    // Assert — exactly one 201 and one 409, seatsAvailable never drops below 0
    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const eventInDb = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(eventInDb.seatsAvailable).toBe(0);
  });
});
