import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError.js";

const MIN_TICKETS_PER_BOOKING = 1;

/**
 * Handles ticket booking, listing a user's bookings, and cancellations.
 * Receives its repository via constructor injection (SOLID: Dependency Inversion).
 */
export class BookingService {
  constructor(bookingRepository) {
    this.bookingRepository = bookingRepository;
  }

  /**
   * Books `tickets` seats for an upcoming event.
   * Throws:
   * - ValidationError (400) if `tickets` is not a whole number >= 1
   * - NotFoundError (404) if the event does not exist
   * - ConflictError (409) if the event has already started or seats are insufficient
   */
  async bookTickets({ userId, eventId, tickets }) {
    // BUSINESS RULE: Ticket count must be a whole number of at least 1.
    if (!Number.isInteger(tickets) || tickets < MIN_TICKETS_PER_BOOKING) {
      throw new ValidationError("Tickets must be a whole number of at least 1.");
    }

    const event = await this.bookingRepository.findEventById(eventId);
    if (!event) {
      throw new NotFoundError("Event not found.", "EVENT_NOT_FOUND");
    }

    // BUSINESS RULE: An event whose date and time have already passed cannot be booked.
    if (new Date(event.startsAt) <= new Date()) {
      throw new ConflictError(
        "This event has already started and cannot be booked.",
        "EVENT_ALREADY_STARTED"
      );
    }

    // BUSINESS RULE: Save price snapshot at booking time (priceAtBooking * tickets).
    const priceAtBooking = event.ticketPrice;
    const totalPrice = priceAtBooking * tickets;

    const result = await this.bookingRepository.createBookingAndDecrementSeats({
      userId,
      eventId,
      tickets,
      priceAtBooking,
      totalPrice,
    });

    if (result.status === "EVENT_NOT_FOUND") {
      throw new NotFoundError("Event not found.", "EVENT_NOT_FOUND");
    }

    if (result.status === "INSUFFICIENT_SEATS") {
      throw new ConflictError(
        "Not enough seats available for this booking.",
        "INSUFFICIENT_SEATS"
      );
    }

    return result.booking;
  }

  /**
   * Returns all bookings belonging to the logged-in user.
   */
  async getMyBookings(userId) {
    return this.bookingRepository.findByUserId(userId);
  }
}
