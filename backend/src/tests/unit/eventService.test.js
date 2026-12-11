import { describe, it, expect, beforeEach } from "vitest";
import { EventService } from "../../services/eventService.js";
import { ConflictError, NotFoundError, ValidationError } from "../../errors/AppError.js";

/**
 * Simple in-memory fake EventRepository for unit testing EventService
 * without touching MySQL (Dependency Inversion Principle).
 */
function createFakeEventRepository() {
  const events = [];
  const bookedEventIds = new Set();
  let nextId = 1;

  return {
    _markHasBookings(eventId) {
      bookedEventIds.add(eventId);
    },
    async findByCode(eventCode) {
      return events.find((e) => e.eventCode === eventCode) || null;
    },
    async findById(id) {
      return events.find((e) => e.id === id) || null;
    },
    async create(data) {
      const event = {
        id: nextId++,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      events.push(event);
      return event;
    },
    async findUpcoming(now) {
      return events
        .filter((e) => e.startsAt > now)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    },
    async search(filters, now) {
      return events
        .filter((e) => e.startsAt > now)
        .filter((e) => !filters.name || e.name.toLowerCase().includes(filters.name.toLowerCase()))
        .filter((e) => !filters.venue || e.venue.toLowerCase().includes(filters.venue.toLowerCase()))
        .filter((e) => !filters.category || e.category === filters.category.toLowerCase())
        .filter((e) => !filters.from || e.startsAt >= filters.from)
        .filter((e) => !filters.to || e.startsAt <= filters.to)
        .filter((e) => filters.minPrice === undefined || e.ticketPrice >= filters.minPrice)
        .filter((e) => filters.maxPrice === undefined || e.ticketPrice <= filters.maxPrice)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    },
    async update(id, data) {
      const index = events.findIndex((e) => e.id === id);
      if (index === -1) return null;
      events[index] = { ...events[index], ...data, updatedAt: new Date() };
      return events[index];
    },
    async hasBookings(id) {
      return bookedEventIds.has(id);
    },
    async deleteById(id) {
      const index = events.findIndex((e) => e.id === id);
      if (index !== -1) events.splice(index, 1);
    },
    async addSeats(id, seatsToAdd) {
      const event = events.find((e) => e.id === id);
      if (!event) return null;
      event.seatsAvailable += seatsToAdd;
      return event;
    },
  };
}

describe("EventService - createEvent & listUpcomingEvents", () => {
  let eventRepository;
  let eventService;

  beforeEach(() => {
    eventRepository = createFakeEventRepository();
    eventService = new EventService(eventRepository);
  });

  it("creates an event and normalizes eventCode to uppercase", async () => {
    // Arrange
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const input = {
      eventCode: "  roc-26-a ",
      name: "Midnight Rock Fest",
      venue: "Mumbai Arena",
      category: "concert",
      startsAt: futureDate,
      ticketPrice: 150000,
      seatsAvailable: 200,
    };

    // Act
    const created = await eventService.createEvent(input);

    // Assert
    expect(created.id).toBe(1);
    expect(created.eventCode).toBe("ROC-26-A");
    expect(created.name).toBe("Midnight Rock Fest");
    expect(created.ticketPrice).toBe(150000);
    expect(created.seatsAvailable).toBe(200);
  });

  it("rejects creating an event when eventCode already exists", async () => {
    // Arrange
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await eventService.createEvent({
      eventCode: "ROC-26-A",
      name: "Midnight Rock Fest",
      venue: "Mumbai Arena",
      category: "concert",
      startsAt: futureDate,
      ticketPrice: 150000,
      seatsAvailable: 200,
    });

    // Act & Assert — lowercase version should still collide
    await expect(
      eventService.createEvent({
        eventCode: "roc-26-a",
        name: "Another Show",
        venue: "Delhi Dome",
        category: "concert",
        startsAt: futureDate,
        ticketPrice: 100000,
        seatsAvailable: 100,
      })
    ).rejects.toThrow(ConflictError);
  });

  it("lists only upcoming events sorted by startsAt ascending", async () => {
    // Arrange
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await eventRepository.create({
      eventCode: "PAST-1",
      name: "Past Concert",
      venue: "Old Hall",
      category: "concert",
      startsAt: yesterday,
      ticketPrice: 50000,
      seatsAvailable: 10,
    });
    await eventRepository.create({
      eventCode: "FUT-2",
      name: "Next Week Show",
      venue: "Big Arena",
      category: "sports",
      startsAt: nextWeek,
      ticketPrice: 80000,
      seatsAvailable: 50,
    });
    await eventRepository.create({
      eventCode: "FUT-1",
      name: "Tomorrow Show",
      venue: "Small Stage",
      category: "theatre",
      startsAt: tomorrow,
      ticketPrice: 60000,
      seatsAvailable: 30,
    });

    // Act
    const upcoming = await eventService.listUpcomingEvents();

    // Assert
    expect(upcoming.map((e) => e.eventCode)).toEqual(["FUT-1", "FUT-2"]);
  });
});

describe("EventService - search, update, delete, addSeats", () => {
  let eventRepository;
  let eventService;

  beforeEach(async () => {
    eventRepository = createFakeEventRepository();
    eventService = new EventService(eventRepository);

    const day = 24 * 60 * 60 * 1000;
    await eventService.createEvent({
      eventCode: "CON-1",
      name: "Indie Rock Night",
      venue: "Mumbai Club",
      category: "concert",
      startsAt: new Date(Date.now() + 3 * day).toISOString(),
      ticketPrice: 100000,
      seatsAvailable: 50,
    });
    await eventService.createEvent({
      eventCode: "SPO-1",
      name: "City Marathon",
      venue: "Delhi Stadium",
      category: "sports",
      startsAt: new Date(Date.now() + 10 * day).toISOString(),
      ticketPrice: 250000,
      seatsAvailable: 100,
    });
  });

  it("searches events by filters and returns empty array when nothing matches", async () => {
    // Act
    const byCategory = await eventService.searchEvents({ category: "concert" });
    const byPrice = await eventService.searchEvents({ minPrice: 200000, maxPrice: 300000 });
    const noMatch = await eventService.searchEvents({ name: "Opera" });

    // Assert
    expect(byCategory.map((e) => e.eventCode)).toEqual(["CON-1"]);
    expect(byPrice.map((e) => e.eventCode)).toEqual(["SPO-1"]);
    expect(noMatch).toEqual([]);
  });

  it("updates event fields and rejects duplicate eventCode from another event", async () => {
    // Act — valid partial update keeping same eventCode
    const updated = await eventService.updateEvent(1, {
      eventCode: "CON-1",
      venue: "Pune Arena",
    });

    // Assert
    expect(updated.venue).toBe("Pune Arena");

    // Act & Assert — colliding with SPO-1
    await expect(
      eventService.updateEvent(1, { eventCode: "spo-1" })
    ).rejects.toThrow(ConflictError);

    // Act & Assert — unknown event id
    await expect(
      eventService.updateEvent(999, { venue: "Nowhere" })
    ).rejects.toThrow(NotFoundError);
  });

  it("deletes an unbooked event, blocks deleting a booked event, and throws 404 on unknown id", async () => {
    // Arrange
    eventRepository._markHasBookings(1);

    // Act & Assert — booked event blocked with 409
    await expect(eventService.deleteEvent(1)).rejects.toThrow(ConflictError);

    // Act & Assert — unbooked event deleted cleanly
    await eventService.deleteEvent(2);
    expect(await eventRepository.findById(2)).toBeNull();

    // Act & Assert — unknown id throws 404
    await expect(eventService.deleteEvent(999)).rejects.toThrow(NotFoundError);
  });

  it("adds seats to an event and rejects invalid seat counts or unknown id", async () => {
    // Act
    const updated = await eventService.addSeats(1, 25);

    // Assert
    expect(updated.seatsAvailable).toBe(75);

    // Act & Assert — invalid seat counts
    await expect(eventService.addSeats(1, 0)).rejects.toThrow(ValidationError);
    await expect(eventService.addSeats(1, 2.5)).rejects.toThrow(ValidationError);
    await expect(eventService.addSeats(999, 10)).rejects.toThrow(NotFoundError);
  });
});
