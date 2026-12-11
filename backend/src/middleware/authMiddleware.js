import jwt from "jsonwebtoken";
import { ForbiddenError, UnauthorizedError } from "../errors/AppError.js";

/**
 * Creates Express middleware that verifies the Bearer JWT token
 * and attaches `req.user = { userId, role }`.
 */
export function createAuthenticateMiddleware(jwtSecret) {
  return function authenticate(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new UnauthorizedError("Authentication token is required."));
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
      return next(new UnauthorizedError("Authentication token is required."));
    }

    try {
      const payload = jwt.verify(token, jwtSecret);
      req.user = {
        userId: payload.userId,
        role: payload.role,
      };
      return next();
    } catch {
      return next(new UnauthorizedError("Invalid or expired authentication token."));
    }
  };
}

/**
 * Express middleware that restricts a route to ADMIN users only.
 * Must be placed after `authenticate`.
 */
export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new ForbiddenError("Admin access is required."));
  }
  return next();
}
