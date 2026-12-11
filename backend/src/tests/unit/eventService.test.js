import { describe, it, expect, beforeEach } from "vitest";
import { EventService } from "../../services/eventService.js";
import { ConflictError } from "../../errors/AppError.js";

/**
 * Simple in-memory fake EventRepository for unit testing EventService
 * without touching MySQL (Dependency Inversion Principle).
 */
function createFakeEventRepository() {
  const events = [];
  let nextId = 1;

  return {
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
