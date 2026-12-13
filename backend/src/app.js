import express from "express";
import cors from "cors";
import { prisma as defaultPrisma } from "./db/prisma.js";
import { PrismaUserRepository } from "./repositories/userRepository.js";
import { PrismaEventRepository } from "./repositories/eventRepository.js";
import { PrismaBookingRepository } from "./repositories/bookingRepository.js";
import { PrismaCouponRepository } from "./repositories/couponRepository.js";
import { PrismaOrderRepository } from "./repositories/orderRepository.js";
import { AuthService } from "./services/authService.js";
import { EventService } from "./services/eventService.js";
import { BookingService } from "./services/bookingService.js";
import { CouponService } from "./services/couponService.js";
import { CheckoutService } from "./services/checkoutService.js";
import { MockPaymentProvider } from "./services/paymentProvider.js";
import { PaymentService } from "./services/paymentService.js";
import { createAuthController } from "./controllers/authController.js";
import { createEventController } from "./controllers/eventController.js";
import { createBookingController } from "./controllers/bookingController.js";
import { createCouponController } from "./controllers/couponController.js";
import { createCheckoutController } from "./controllers/checkoutController.js";
import { createPaymentController } from "./controllers/paymentController.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createEventRouter } from "./routes/eventRoutes.js";
import { createBookingRouter } from "./routes/bookingRoutes.js";
import { createCouponRouter, createAdminCouponRouter } from "./routes/couponRoutes.js";
import { createCheckoutRouter, createOrderRouter } from "./routes/checkoutRoutes.js";
import { createAuthenticateMiddleware, requireAdmin } from "./middleware/authMiddleware.js";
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
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const couponRepository = new PrismaCouponRepository(prisma);
  const orderRepository = new PrismaOrderRepository(prisma);

  const authService = new AuthService(userRepository, { jwtSecret, jwtExpiresIn });
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository);
  const couponService = new CouponService(couponRepository);
  const checkoutService = new CheckoutService({
    orderRepository,
    eventRepository,
    userRepository,
    couponService,
  });
  const paymentProvider = new MockPaymentProvider();
  const paymentService = new PaymentService({ orderRepository, paymentProvider });

  const authController = createAuthController(authService);
  const eventController = createEventController(eventService);
  const bookingController = createBookingController(bookingService);
  const couponController = createCouponController(couponService, eventRepository);
  const checkoutController = createCheckoutController(checkoutService);
  const paymentController = createPaymentController(paymentService);
  const authenticate = createAuthenticateMiddleware(jwtSecret);

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(authController));
  app.use("/api/events", createEventRouter(eventController, authenticate, requireAdmin, bookingController));
  app.use("/api/bookings", createBookingRouter(bookingController, authenticate));
  app.use("/api/coupons", createCouponRouter(couponController, authenticate));
  app.use("/api/admin/coupons", createAdminCouponRouter(couponController, authenticate, requireAdmin));
  app.use("/api/checkout", createCheckoutRouter(checkoutController, authenticate));
  app.use("/api/orders", createOrderRouter(checkoutController, paymentController, authenticate));

  app.use(errorHandler);

  return app;
}
