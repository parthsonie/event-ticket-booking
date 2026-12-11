import { describe, it, expect, beforeEach } from "vitest";
import { BookingService } from "../../services/bookingService.js";
import { ConflictError, NotFoundError, ValidationError } from "../../errors/AppError.js";

/**
 * In-memory fake BookingRepository that mimics our MySQL transactional
 * booking operations for fast unit tests.
 */
function createFakeBookingRepository(seedEvents = []) {
  const events = seedEvents.map((e) => ({ ...e }));
  const bookings = [];
  let nextBookingId = 1;

  return {
    _events: events,
    async findEventById(eventId) {
      return events.find((e) => e.id === eventId) || null;
    },
    async createBookingAndDecrementSeats({ userId, eventId, tickets, priceAtBooking, totalPrice }) {
      const event = events.find((e) => e.id === eventId);
      if (!event) return { status: "EVENT_NOT_FOUND" };
      if (event.seatsAvailable < tickets) return { status: "INSUFFICIENT_SEATS" };

      event.seatsAvailable -= tickets;
      const booking = {
        id: nextBookingId++,
        userId,
        eventId,
        tickets,
        priceAtBooking,
        totalPrice,
        status: "CONFIRMED",
        bookedAt: new Date(),
        cancelledAt: null,
        event: { ...event },
      };
      bookings.push(booking);
      return { status: "OK", booking };
    },
    async findByUserId(userId) {
      return bookings.filter((b) => b.userId === userId);
    },
  };
}

describe("BookingService - bookTickets & getMyBookings", () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 60 * 60 * 1000);
  let bookingRepository;
  let bookingService;

  beforeEach(() => {
    bookingRepository = createFakeBookingRepository([
      {
        id: 1,
        eventCode: "CON-1",
        name: "Indie Night",
        venue: "Mumbai Club",
        category: "concert",
        startsAt: futureDate,
        ticketPrice: 150000,
        seatsAvailable: 10,
      },
      {
        id: 2,
        eventCode: "OLD-1",
        name: "Yesterday Show",
        venue: "Old Hall",
        category: "theatre",
        startsAt: pastDate,
        ticketPrice: 80000,
        seatsAvailable: 5,
      },
    ]);
    bookingService = new BookingService(bookingRepository);
  });

  it("creates a CONFIRMED booking, calculates totalPrice, and decreases seats", async () => {
    // Act
    const booking = await bookingService.bookTickets({
      userId: 10,
      eventId: 1,
      tickets: 3,
    });

    // Assert
    expect(booking.status).toBe("CONFIRMED");
    expect(booking.tickets).toBe(3);
    expect(booking.priceAtBooking).toBe(150000);
    expect(booking.totalPrice).toBe(450000);
    expect(booking.bookedAt).toBeInstanceOf(Date);

    const updatedEvent = await bookingRepository.findEventById(1);
    expect(updatedEvent.seatsAvailable).toBe(7);
  });

  it("rejects 0, negative, decimal, or missing ticket counts without changing seats", async () => {
    // Act & Assert
    for (const badCount of [0, -2, 1.5, "2", undefined]) {
      await expect(
        bookingService.bookTickets({ userId: 10, eventId: 1, tickets: badCount })
      ).rejects.toThrow(ValidationError);
    }

    const event = await bookingRepository.findEventById(1);
    expect(event.seatsAvailable).toBe(10);
  });

  it("rejects booking when tickets exceed seatsAvailable without changing seats", async () => {
    // Act & Assert
    await expect(
      bookingService.bookTickets({ userId: 10, eventId: 1, tickets: 11 })
    ).rejects.toThrow(ConflictError);

    const event = await bookingRepository.findEventById(1);
    expect(event.seatsAvailable).toBe(10);
  });

  it("rejects booking for a past or already-started event", async () => {
    // Act & Assert
    await expect(
      bookingService.bookTickets({ userId: 10, eventId: 2, tickets: 1 })
    ).rejects.toThrow(ConflictError);

    const pastEvent = await bookingRepository.findEventById(2);
    expect(pastEvent.seatsAvailable).toBe(5);
  });

  it("throws NotFoundError when booking an unknown event", async () => {
    await expect(
      bookingService.bookTickets({ userId: 10, eventId: 999, tickets: 1 })
    ).rejects.toThrow(NotFoundError);
  });

  it("keeps the original price snapshot even if event price changes later", async () => {
    // Arrange
    const booking = await bookingService.bookTickets({
      userId: 10,
      eventId: 1,
      tickets: 2,
    });

    // Act — event price increases later
    bookingRepository._events[0].ticketPrice = 999900;

    // Assert
    const myBookings = await bookingService.getMyBookings(10);
    expect(myBookings[0].id).toBe(booking.id);
    expect(myBookings[0].priceAtBooking).toBe(150000);
    expect(myBookings[0].totalPrice).toBe(300000);
  });

  it("getMyBookings returns only the logged-in user's bookings", async () => {
    // Arrange
    await bookingService.bookTickets({ userId: 10, eventId: 1, tickets: 1 });
    await bookingService.bookTickets({ userId: 20, eventId: 1, tickets: 2 });

    // Act
    const user10Bookings = await bookingService.getMyBookings(10);

    // Assert
    expect(user10Bookings).toHaveLength(1);
    expect(user10Bookings[0].userId).toBe(10);
  });
});
