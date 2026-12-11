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

describe("Events API integration (MySQL)", () => {
  let prisma;
  let app;
  let adminToken;
  let userToken;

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

    const admin = await prisma.user.create({
      data: { name: "Admin", email: "admin@test.com", passwordHash, role: "ADMIN" },
    });
    const user = await prisma.user.create({
      data: { name: "User", email: "user@test.com", passwordHash, role: "USER" },
    });

    adminToken = signToken(admin);
    userToken = signToken(user);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("rejects unauthenticated requests to /api/events with 401", async () => {
    const response = await request(app).get("/api/events");
    expect(response.status).toBe(401);
  });

  it("blocks non-admin USER from creating, updating, deleting, or adding seats (403)", async () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    const createRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        eventCode: "CON-1",
        name: "Rock Show",
        venue: "Arena",
        category: "concert",
        startsAt: future,
        ticketPrice: 100000,
        seatsAvailable: 50,
      });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put("/api/events/1")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ venue: "New Arena" });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete("/api/events/1")
      .set("Authorization", `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);

    const seatsRes = await request(app)
      .post("/api/events/1/add-seats")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(seatsRes.status).toBe(403);
  });

  it("ADMIN can create an event and duplicate eventCode returns 409", async () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    const payload = {
      eventCode: "mar-27",
      name: "Spring Jazz",
      venue: "Blue Note",
      category: "concert",
      startsAt: future,
      ticketPrice: 150000,
      seatsAvailable: 100,
    };

    const first = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(first.status).toBe(201);
    expect(first.body.event.eventCode).toBe("MAR-27");

    const duplicate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("EVENT_CODE_TAKEN");
  });

  it("GET /api/events returns only upcoming events sorted by date", async () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const later = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

    await prisma.event.createMany({
      data: [
        { eventCode: "OLD-1", name: "Past", venue: "A", category: "concert", startsAt: past, ticketPrice: 100, seatsAvailable: 10 },
        { eventCode: "LAT-1", name: "Later", venue: "B", category: "sports", startsAt: later, ticketPrice: 200, seatsAvailable: 10 },
        { eventCode: "SOO-1", name: "Soon", venue: "C", category: "theatre", startsAt: soon, ticketPrice: 300, seatsAvailable: 10 },
      ],
    });

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((e) => e.eventCode)).toEqual(["SOO-1", "LAT-1"]);
  });

  it("GET /api/events/search filters by name, venue, category, date range, and price range", async () => {
    const day = 24 * 60 * 60 * 1000;
    const d1 = new Date(Date.now() + 3 * day);
    const d2 = new Date(Date.now() + 15 * day);

    await prisma.event.createMany({
      data: [
        { eventCode: "JAZZ-1", name: "Jazz Night", venue: "Mumbai Hall", category: "concert", startsAt: d1, ticketPrice: 100000, seatsAvailable: 20 },
        { eventCode: "TECH-1", name: "JS Conf", venue: "Bengaluru Center", category: "conference", startsAt: d2, ticketPrice: 300000, seatsAvailable: 50 },
      ],
    });

    const res = await request(app)
      .get("/api/events/search")
      .query({ category: "concert", minPrice: 50000, maxPrice: 150000, venue: "Mumbai" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.eventCode)).toEqual(["JAZZ-1"]);

    const emptyRes = await request(app)
      .get("/api/events/search")
      .query({ name: "Nonexistent" })
      .set("Authorization", `Bearer ${userToken}`);

    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.events).toEqual([]);
  });

  it("ADMIN can update, add-seats, and delete an event", async () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const created = await prisma.event.create({
      data: {
        eventCode: "THE-1",
        name: "Hamlet",
        venue: "Old Globe",
        category: "theatre",
        startsAt: future,
        ticketPrice: 120000,
        seatsAvailable: 40,
      },
    });

    const updated = await request(app)
      .put(`/api/events/${created.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ venue: "New Globe" });
    expect(updated.status).toBe(200);
    expect(updated.body.event.venue).toBe("New Globe");

    const added = await request(app)
      .post(`/api/events/${created.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 25 });
    expect(added.status).toBe(200);
    expect(added.body.event.seatsAvailable).toBe(65);

    const deleted = await request(app)
      .delete(`/api/events/${created.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);
  });
});
