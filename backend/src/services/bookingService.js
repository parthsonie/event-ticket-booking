import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../errors/AppError.js";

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

  /**
   * Cancels a booking and returns its tickets to the event's available seats.
   * Throws:
   * - NotFoundError (404) if booking does not exist
   * - ForbiddenError (403) if the caller is not the booking owner
   * - ConflictError (409) if already cancelled or if the event has started
   */
  async cancelBooking({ bookingId, userId }) {
    const booking = await this.bookingRepository.findBookingWithEventById(bookingId);
    if (!booking) {
      throw new NotFoundError("Booking not found.", "BOOKING_NOT_FOUND");
    }

    // BUSINESS RULE: Only the user who made a booking can cancel it.
    if (booking.userId !== userId) {
      throw new ForbiddenError("You can only cancel your own bookings.");
    }

    // BUSINESS RULE: A booking cannot be cancelled twice.
    if (booking.status === "CANCELLED") {
      throw new ConflictError("This booking has already been cancelled.", "ALREADY_CANCELLED");
    }

    // BUSINESS RULE: Cancellation is only allowed before the event starts.
    if (new Date(booking.event.startsAt) <= new Date()) {
      throw new ConflictError(
        "Cannot cancel a booking after the event has started.",
        "EVENT_ALREADY_STARTED"
      );
    }

    const result = await this.bookingRepository.cancelBookingAndReturnSeats({
      bookingId: booking.id,
      eventId: booking.eventId,
      tickets: booking.tickets,
    });

    if (result.status === "ALREADY_CANCELLED") {
      throw new ConflictError("This booking has already been cancelled.", "ALREADY_CANCELLED");
    }

    return result.booking;
  }
}
