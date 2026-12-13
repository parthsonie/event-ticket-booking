/**
 * Prisma-backed repository for Booking database operations.
 * Uses database transactions and conditional updates to prevent race conditions.
 */
export class PrismaBookingRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async findEventById(eventId) {
    return this.prisma.event.findUnique({ where: { id: eventId } });
  }

  /**
   * Atomically decrements `seatsAvailable` and creates a CONFIRMED booking
   * inside one MySQL transaction so concurrent requests cannot oversell seats.
   */
  async createBookingAndDecrementSeats({
    userId,
    eventId,
    tickets,
    priceAtBooking,
    totalPrice,
  }) {
    return this.prisma.$transaction(async (tx) => {
      // Atomic check-and-decrement: only updates if enough seats remain.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) return { status: "EVENT_NOT_FOUND" };
        return { status: "INSUFFICIENT_SEATS" };
      }

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          priceAtBooking,
          totalPrice,
          status: "CONFIRMED",
        },
        include: { event: true },
      });

      return { status: "OK", booking };
    });
  }

  async findByUserId(userId) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: "desc" },
    });
  }

  async findBookingWithEventById(bookingId) {
    return this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
  }

  /**
   * Atomically marks a CONFIRMED booking as CANCELLED and returns its tickets
   * to `Event.seatsAvailable` inside one MySQL transaction.
   */
  async cancelBookingAndReturnSeats({ bookingId, eventId, tickets }) {
    return this.prisma.$transaction(async (tx) => {
      const flipped = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: "CONFIRMED",
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
        },
      });

      if (flipped.count === 0) {
        return { status: "ALREADY_CANCELLED" };
      }

      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: tickets },
        },
      });

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (booking.orderId) {
        await tx.refund.create({
          data: {
            bookingId: booking.id,
            orderId: booking.orderId,
            amount: booking.totalPrice,
            status: "PROCESSED",
          },
        });
      }

      return { status: "OK", booking };
    });
  }
}
