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

describe("Coupons API integration (MySQL)", () => {
  let prisma;
  let app;
  let adminToken;
  let userToken;
  let eventId;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = createApp({ prisma, jwtSecret: TEST_SECRET, jwtExpiresIn: "1d" });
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

    const event = await prisma.event.create({
      data: {
        eventCode: "CON-1",
        name: "Rock Show",
        venue: "Dome",
        category: "concert",
        startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 150000, // ₹1,500
        seatsAvailable: 50,
      },
    });
    eventId = event.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("ADMIN can create, list, and toggle coupons while USER is blocked (403)", async () => {
    const day = 24 * 60 * 60 * 1000;
    const payload = {
      code: "encore10",
      type: "PERCENT",
      value: 10,
      maxDiscount: 50000,
      minOrderAmount: 0,
      validFrom: new Date(Date.now() - day).toISOString(),
      validTo: new Date(Date.now() + 10 * day).toISOString(),
      perUserLimit: 1,
    };

    const userRes = await request(app)
      .post("/api/admin/coupons")
      .set("Authorization", `Bearer ${userToken}`)
      .send(payload);
    expect(userRes.status).toBe(403);

    const createRes = await request(app)
      .post("/api/admin/coupons")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);
    expect(createRes.status).toBe(201);
    expect(createRes.body.coupon.code).toBe("ENCORE10");

    const listRes = await request(app)
      .get("/api/admin/coupons")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.coupons).toHaveLength(1);

    const toggleRes = await request(app)
      .patch(`/api/admin/coupons/${createRes.body.coupon.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ active: false });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.coupon.active).toBe(false);
  });

  it("POST /api/coupons/validate computes server-side subtotal and discount", async () => {
    const day = 24 * 60 * 60 * 1000;
    await prisma.coupon.create({
      data: {
        code: "ENCORE10",
        type: "PERCENT",
        value: 10,
        maxDiscount: 50000,
        minOrderAmount: 0,
        validFrom: new Date(Date.now() - day),
        validTo: new Date(Date.now() + 10 * day),
        perUserLimit: 1,
        active: true,
      },
    });

    const res = await request(app)
      .post("/api/coupons/validate")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        code: "encore10",
        items: [{ eventId, tickets: 2 }],
      });

    expect(res.status).toBe(200);
    expect(res.body.subtotal).toBe(300000);
    expect(res.body.discountAmount).toBe(30000);
    expect(res.body.grandTotal).toBe(270000);
  });

  it("rate-limits repeated invalid coupon attempts with 429", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post("/api/coupons/validate")
        .set("Authorization", `Bearer ${userToken}`)
        .send({ code: `BAD${i}`, items: [{ eventId, tickets: 1 }] });
      expect(res.status).toBe(404);
    }

    const blocked = await request(app)
      .post("/api/coupons/validate")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ code: "BAD6", items: [{ eventId, tickets: 1 }] });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("TOO_MANY_REQUESTS");
  });
});
