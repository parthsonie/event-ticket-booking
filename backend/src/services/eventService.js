import { ConflictError } from "../errors/AppError.js";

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
}
