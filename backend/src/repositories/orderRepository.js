import { ConflictError } from "../errors/AppError.js";

/**
 * Prisma-backed repository for single-transaction checkout Orders and Bookings.
 */
export class PrismaOrderRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /**
   * Atomically decrements seats for all items and creates the Order, OrderItems,
   * CONFIRMED Bookings, and optional CouponRedemption in one MySQL transaction.
   */
  async createConfirmedOrderAndBookings(input) {
    return this.prisma.$transaction(async (tx) => {
      // Sort by eventId so concurrent multi-event checkouts lock rows in the same order.
      const sortedItems = [...input.itemsWithPrices].sort((a, b) => a.eventId - b.eventId);

      for (const item of sortedItems) {
        const updated = await tx.event.updateMany({
          where: {
            id: item.eventId,
            seatsAvailable: { gte: item.tickets },
          },
          data: {
            seatsAvailable: { decrement: item.tickets },
          },
        });

        if (updated.count === 0) {
          throw new ConflictError(
            `Not enough seats available for ${item.eventName}.`,
            "INSUFFICIENT_SEATS"
          );
        }
      }

      const order = await tx.order.create({
        data: {
          userId: input.userId,
          status: "CONFIRMED",
          paymentMethod: input.paymentMethod,
          subtotal: input.subtotal,
          discountAmount: input.discountAmount,
          grandTotal: input.grandTotal,
          couponId: input.couponId,
          couponCodeSnapshot: input.couponCodeSnapshot,
          bookedFor: input.bookedFor,
          attendeeName: input.attendeeName,
          attendeeEmail: input.attendeeEmail,
          attendeePhone: input.attendeePhone,
          items: {
            create: sortedItems.map((item) => ({
              eventId: item.eventId,
              tickets: item.tickets,
              priceAtCheckout: item.priceAtCheckout,
              lineTotal: item.lineTotal,
            })),
          },
        },
        include: {
          items: { include: { event: true } },
        },
      });

      const bookings = [];
      for (const item of sortedItems) {
        const booking = await tx.booking.create({
          data: {
            userId: input.userId,
            eventId: item.eventId,
            orderId: order.id,
            tickets: item.tickets,
            priceAtBooking: item.priceAtCheckout,
            totalPrice: item.lineTotal,
            status: "CONFIRMED",
            bookedFor: input.bookedFor,
            attendeeName: input.attendeeName,
            attendeeEmail: input.attendeeEmail,
            attendeePhone: input.attendeePhone,
          },
          include: { event: true },
        });
        bookings.push(booking);
      }

      if (input.couponId) {
        await tx.couponRedemption.create({
          data: {
            couponId: input.couponId,
            userId: input.userId,
            orderId: order.id,
          },
        });
      }

      if (input.savePhone && input.bookedFor === "SELF") {
        await tx.user.update({
          where: { id: input.userId },
          data: { phone: input.attendeePhone },
        });
      }

      return { order, bookings };
    });
  }

  async findOrderById(orderId) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { event: true } },
        bookings: { include: { event: true } },
      },
    });
  }
}
