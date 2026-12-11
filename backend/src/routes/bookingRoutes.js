import { Router } from "express";

/**
 * Mounts protected /api/bookings routes.
 */
export function createBookingRouter(bookingController, authenticate) {
  const router = Router();

  router.use(authenticate);

  router.get("/me", bookingController.myBookings);
  router.post("/:id/cancel", bookingController.cancel);

  return router;
}
