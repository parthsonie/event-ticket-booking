import { ValidationError } from "../errors/AppError.js";

/**
 * Parses and validates a positive integer route `:id`.
 */
function parseEventId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Event id must be a positive integer.");
  }
  return id;
}

/**
 * Parses optional search query parameters into typed filters.
 */
function parseSearchFilters(query) {
  const filters = {};
  if (query.name) filters.name = String(query.name).trim();
  if (query.venue) filters.venue = String(query.venue).trim();
  if (query.category) filters.category = String(query.category).trim();
  if (query.from) filters.from = new Date(String(query.from));
  if (query.to) filters.to = new Date(String(query.to));
  if (query.minPrice !== undefined && query.minPrice !== "") {
    filters.minPrice = Number(query.minPrice);
  }
  if (query.maxPrice !== undefined && query.maxPrice !== "") {
    filters.maxPrice = Number(query.maxPrice);
  }
  return filters;
}

/**
 * HTTP controller for Event endpoints.
 */
export function createEventController(eventService) {
  return {
    async create(req, res, next) {
      try {
        const event = await eventService.createEvent(req.body);
        res.status(201).json({ event });
      } catch (error) {
        next(error);
      }
    },

    async listUpcoming(_req, res, next) {
      try {
        const events = await eventService.listUpcomingEvents();
        res.status(200).json({ events });
      } catch (error) {
        next(error);
      }
    },

    async search(req, res, next) {
      try {
        const filters = parseSearchFilters(req.query);
        const events = await eventService.searchEvents(filters);
        res.status(200).json({ events });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const id = parseEventId(req.params.id);
        const event = await eventService.updateEvent(id, req.body);
        res.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        const id = parseEventId(req.params.id);
        await eventService.deleteEvent(id);
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },

    async addSeats(req, res, next) {
      try {
        const id = parseEventId(req.params.id);
        const event = await eventService.addSeats(id, req.body.seats);
        res.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    },
  };
}
