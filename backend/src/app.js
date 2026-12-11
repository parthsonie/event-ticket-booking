import express from "express";
import cors from "cors";
import { prisma as defaultPrisma } from "./db/prisma.js";
import { PrismaUserRepository } from "./repositories/userRepository.js";
import { AuthService } from "./services/authService.js";
import { createAuthController } from "./controllers/authController.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

/**
 * Builds and configures the Express application.
 * Accepts optional dependencies so tests can pass a test Prisma client and JWT secret.
 */
export function createApp(options = {}) {
  const prisma = options.prisma || defaultPrisma;
  const jwtSecret = options.jwtSecret || process.env.JWT_SECRET || "dev-secret";
  const jwtExpiresIn = options.jwtExpiresIn || process.env.JWT_EXPIRES_IN || "1d";

  const userRepository = new PrismaUserRepository(prisma);
  const authService = new AuthService(userRepository, { jwtSecret, jwtExpiresIn });
  const authController = createAuthController(authService);

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(authController));

  app.use(errorHandler);

  return app;
}
