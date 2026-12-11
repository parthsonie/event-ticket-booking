import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";
import { createAuthenticateMiddleware, requireAdmin } from "../../middleware/authMiddleware.js";
import { ForbiddenError, UnauthorizedError } from "../../errors/AppError.js";

const TEST_SECRET = "test-secret";

describe("authMiddleware", () => {
  const authenticate = createAuthenticateMiddleware(TEST_SECRET);

  it("calls next with UnauthorizedError when Authorization header is missing", () => {
    // Arrange
    const req = { headers: {} };
    const next = vi.fn();

    // Act
    authenticate(req, {}, next);

    // Assert
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it("calls next with UnauthorizedError when token is invalid or expired", () => {
    // Arrange
    const req = { headers: { authorization: "Bearer not-a-real-token" } };
    const next = vi.fn();

    // Act
    authenticate(req, {}, next);

    // Assert
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it("attaches req.user and calls next() when token is valid", () => {
    // Arrange
    const token = jwt.sign({ userId: 42, role: "USER" }, TEST_SECRET, { expiresIn: "1h" });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = vi.fn();

    // Act
    authenticate(req, {}, next);

    // Assert
    expect(req.user).toEqual({ userId: 42, role: "USER" });
    expect(next).toHaveBeenCalledWith();
  });

  it("requireAdmin calls next with ForbiddenError when user is not ADMIN", () => {
    // Arrange
    const req = { user: { userId: 1, role: "USER" } };
    const next = vi.fn();

    // Act
    requireAdmin(req, {}, next);

    // Assert
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });

  it("requireAdmin calls next() when user is ADMIN", () => {
    // Arrange
    const req = { user: { userId: 1, role: "ADMIN" } };
    const next = vi.fn();

    // Act
    requireAdmin(req, {}, next);

    // Assert
    expect(next).toHaveBeenCalledWith();
  });
});
