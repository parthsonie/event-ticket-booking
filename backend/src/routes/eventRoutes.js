import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, "Event code is required"),
  name: z.string().trim().min(1, "Event name is required"),
  venue: z.string().trim().min(1, "Venue is required"),
  category: z.string().trim().min(1, "Category is required"),
  startsAt: z.string().datetime({ message: "startsAt must be a valid ISO date" }),
  ticketPrice: z.number().int().min(0, "ticketPrice must be >= 0"),
  seatsAvailable: z.number().int().min(0, "seatsAvailable must be >= 0"),
});

const updateEventSchema = createEventSchema.partial();

const addSeatsSchema = z.object({
  seats: z.number().int().min(1, "seats must be a whole number of at least 1"),
});

/**
 * Mounts protected /api/events routes.
 * Note: `/search` is registered before `/:id` so "search" is never parsed as an id.
 */
export function createEventRouter(eventController, authenticate, requireAdmin, bookingController) {
  const router = Router();

  router.use(authenticate);

  router.get("/", eventController.listUpcoming);
  router.get("/search", eventController.search);

  router.post("/", requireAdmin, validateBody(createEventSchema), eventController.create);
  router.put("/:id", requireAdmin, validateBody(updateEventSchema), eventController.update);
  router.delete("/:id", requireAdmin, eventController.remove);
  router.post("/:id/add-seats", requireAdmin, validateBody(addSeatsSchema), eventController.addSeats);

  if (bookingController) {
    router.post("/:id/book", bookingController.book);
  }

  return router;
}
