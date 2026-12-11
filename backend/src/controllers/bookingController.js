import { ValidationError } from "../errors/AppError.js";

/**
 * Parses and validates a positive integer route `:id`.
 */
function parsePositiveId(rawId, label) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError(`${label} id must be a positive integer.`);
  }
  return id;
}

/**
 * HTTP controller for Booking endpoints.
 */
export function createBookingController(bookingService) {
  return {
    async book(req, res, next) {
      try {
        const eventId = parsePositiveId(req.params.id, "Event");
        const booking = await bookingService.bookTickets({
          userId: req.user.userId,
          eventId,
          tickets: req.body?.tickets,
        });
        res.status(201).json({ booking });
      } catch (error) {
        next(error);
      }
    },

    async myBookings(req, res, next) {
      try {
        const bookings = await bookingService.getMyBookings(req.user.userId);
        res.status(200).json({ bookings });
      } catch (error) {
        next(error);
      }
    },

    async cancel(req, res, next) {
      try {
        const bookingId = parsePositiveId(req.params.id, "Booking");
        const booking = await bookingService.cancelBooking({
          bookingId,
          userId: req.user.userId,
        });
        res.status(200).json({ booking });
      } catch (error) {
        next(error);
      }
    },
  };
}
