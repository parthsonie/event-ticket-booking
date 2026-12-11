import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../../app.js";
import { createTestPrisma, resetDatabase } from "../helpers/testDb.js";

describe("Auth API integration (MySQL)", () => {
  let prisma;
  let app;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = createApp({
      prisma,
      jwtSecret: "integration-test-secret",
      jwtExpiresIn: "1d",
    });
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("POST /api/auth/register creates a USER in MySQL and omits passwordHash", async () => {
    // Arrange
    const payload = {
      name: "Priya Nair",
      email: "priya@example.com",
      password: "Password123!",
    };

    // Act
    const response = await request(app).post("/api/auth/register").send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("priya@example.com");
    expect(response.body.user.role).toBe("USER");
    expect(response.body.user.passwordHash).toBeUndefined();

    const saved = await prisma.user.findUnique({ where: { email: "priya@example.com" } });
    expect(saved).not.toBeNull();
  });

  it("POST /api/auth/register returns 409 when email already exists", async () => {
    // Arrange
    const payload = {
      name: "Priya Nair",
      email: "priya@example.com",
      password: "Password123!",
    };
    await request(app).post("/api/auth/register").send(payload);

    // Act
    const response = await request(app).post("/api/auth/register").send(payload);

    // Assert
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("POST /api/auth/register returns 400 for invalid input", async () => {
    // Arrange
    const badPayload = {
      name: "",
      email: "not-an-email",
      password: "123",
    };

    // Act
    const response = await request(app).post("/api/auth/register").send(badPayload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("POST /api/auth/login returns 200 with JWT for valid credentials", async () => {
    // Arrange
    await request(app).post("/api/auth/register").send({
      name: "Priya Nair",
      email: "priya@example.com",
      password: "Password123!",
    });

    // Act
    const response = await request(app).post("/api/auth/login").send({
      email: "priya@example.com",
      password: "Password123!",
    });

    // Assert
    expect(response.status).toBe(200);
    expect(response.body.token).toBeTypeOf("string");
    expect(response.body.user.email).toBe("priya@example.com");
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it("POST /api/auth/login returns 401 for wrong password", async () => {
    // Arrange
    await request(app).post("/api/auth/register").send({
      name: "Priya Nair",
      email: "priya@example.com",
      password: "Password123!",
    });

    // Act
    const response = await request(app).post("/api/auth/login").send({
      email: "priya@example.com",
      password: "WrongPassword!",
    });

    // Assert
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
