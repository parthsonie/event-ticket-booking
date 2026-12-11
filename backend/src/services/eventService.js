import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError.js";

const MIN_SEATS_TO_ADD = 1;

/**
 * Normalizes event codes so MySQL case-insensitive uniqueness
 * matches JavaScript checks predictably.
 */
function normalizeEventCode(eventCode) {
  return eventCode.trim().toUpperCase();
}

/**
 * Handles Event business rules (unique event codes, upcoming filtering,
 * search, updates, deletion, and adding seats).
 */
export class EventService {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  /**
   * Creates a new event.
   * Throws ConflictError (409) if `eventCode` is already in use.
   */
  async createEvent(input) {
    const eventCode = normalizeEventCode(input.eventCode);

    // BUSINESS RULE: No two events may share an event code.
    const existing = await this.eventRepository.findByCode(eventCode);
    if (existing) {
      throw new ConflictError(
        `An event with code ${eventCode} already exists.`,
        "EVENT_CODE_TAKEN"
      );
    }

    return this.eventRepository.create({
      eventCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      startsAt: new Date(input.startsAt),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  /**
   * Lists all upcoming events (`startsAt > now`), sorted soonest first.
   */
  async listUpcomingEvents() {
    return this.eventRepository.findUpcoming(new Date());
  }

  /**
   * Searches upcoming events by name, venue, category, date range, and price range.
   */
  async searchEvents(filters = {}) {
    return this.eventRepository.search(filters, new Date());
  }

  /**
   * Updates an event's details (partial updates supported).
   * Throws NotFoundError (404) if missing, or ConflictError (409) if eventCode collides.
   */
  async updateEvent(id, input) {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError("Event not found.", "EVENT_NOT_FOUND");
    }

    const updateData = { ...input };

    if (input.eventCode !== undefined) {
      const normalizedCode = normalizeEventCode(input.eventCode);

      // BUSINESS RULE: Updating to a code owned by a different event is forbidden.
      const codeOwner = await this.eventRepository.findByCode(normalizedCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          `An event with code ${normalizedCode} already exists.`,
          "EVENT_CODE_TAKEN"
        );
      }
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) updateData.name = input.name.trim();
    if (input.venue !== undefined) updateData.venue = input.venue.trim();
    if (input.category !== undefined) updateData.category = input.category.trim().toLowerCase();
    if (input.startsAt !== undefined) updateData.startsAt = new Date(input.startsAt);

    return this.eventRepository.update(id, updateData);
  }

  /**
   * Deletes an event if it has no bookings.
   * Throws NotFoundError (404) if missing, or ConflictError (409) if bookings exist.
   */
  async deleteEvent(id) {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError("Event not found.", "EVENT_NOT_FOUND");
    }

    // BUSINESS RULE: Protect existing customer booking records by blocking deletion.
    const hasBookings = await this.eventRepository.hasBookings(id);
    if (hasBookings) {
      throw new ConflictError(
        "Cannot delete an event that already has bookings.",
        "EVENT_HAS_BOOKINGS"
      );
    }

    await this.eventRepository.deleteById(id);
  }

  /**
   * Adds seats to an existing event (Admin only).
   * Throws ValidationError (400) if seats is not a whole number >= 1, or NotFoundError (404).
   */
  async addSeats(id, seats) {
    // BUSINESS RULE: Added seats must be a whole number of at least 1.
    if (!Number.isInteger(seats) || seats < MIN_SEATS_TO_ADD) {
      throw new ValidationError("Seats to add must be a whole number of at least 1.");
    }

    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError("Event not found.", "EVENT_NOT_FOUND");
    }

    return updated;
  }
}
