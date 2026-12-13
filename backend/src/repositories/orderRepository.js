import { ConflictError } from "../errors/AppError.js";

/**
 * Prisma-backed repository for Orders, OrderItems, and SeatHolds.
 * Uses transactions and atomic seat updates to prevent overselling.
 */
export class PrismaOrderRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  /**
   * Finds all ACTIVE seat holds whose `expiresAt <= now` and atomically
   * returns their seats to `Event.seatsAvailable` while marking orders EXPIRED.
   */
  async releaseExpiredHolds(now = new Date()) {
    const expiredHolds = await this.prisma.seatHold.findMany({
      where: { status: "ACTIVE", expiresAt: { lte: now } },
    });

    for (const hold of expiredHolds) {
      await this.prisma.$transaction(async (tx) => {
        const flipped = await tx.seatHold.updateMany({
          where: { id: hold.id, status: "ACTIVE" },
          data: { status: "EXPIRED" },
        });
        if (flipped.count === 0) return;

        await tx.event.update({
          where: { id: hold.eventId },
          data: { seatsAvailable: { increment: hold.tickets } },
        });

        await tx.order.updateMany({
          where: { id: hold.orderId, status: "PENDING_PAYMENT" },
          data: { status: "EXPIRED" },
        });
      });
    }
  }

  /**
   * Atomically decrements seats for all items and creates the Order,
   * OrderItems, and active SeatHolds in one MySQL transaction.
   */
  async createCheckoutOrderWithHolds(input) {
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
          status: "PENDING_PAYMENT",
          subtotal: input.subtotal,
          discountAmount: input.discountAmount,
          grandTotal: input.grandTotal,
          couponId: input.couponId,
          couponCodeSnapshot: input.couponCodeSnapshot,
          bookedFor: input.bookedFor,
          attendeeName: input.attendeeName,
          attendeeEmail: input.attendeeEmail,
          attendeePhone: input.attendeePhone,
          expiresAt: input.expiresAt,
          items: {
            create: sortedItems.map((item) => ({
              eventId: item.eventId,
              tickets: item.tickets,
              priceAtCheckout: item.priceAtCheckout,
              lineTotal: item.lineTotal,
            })),
          },
          seatHolds: {
            create: sortedItems.map((item) => ({
              eventId: item.eventId,
              tickets: item.tickets,
              status: "ACTIVE",
              expiresAt: input.expiresAt,
            })),
          },
        },
        include: {
          items: { include: { event: true } },
          payments: true,
          bookings: true,
        },
      });

      if (input.savePhone && input.bookedFor === "SELF") {
        await tx.user.update({
          where: { id: input.userId },
          data: { phone: input.attendeePhone },
        });
      }

      return order;
    });
  }

  async findOrderById(orderId) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { event: true } },
        seatHolds: true,
        payments: true,
        bookings: { include: { event: true } },
      },
    });
  }

  async findPaymentByIdempotencyKey(idempotencyKey) {
    return this.prisma.payment.findUnique({ where: { idempotencyKey } });
  }

  async createPendingPayment({ orderId, idempotencyKey, mode, amount, maskedDetail }) {
    return this.prisma.payment.create({
      data: {
        orderId,
        idempotencyKey,
        mode,
        status: "PENDING",
        amount,
        maskedDetail,
      },
    });
  }

  /**
   * Marks payment SUCCEEDED, order PAID, holds CONSUMED, creates CONFIRMED bookings,
   * and records CouponRedemption in one atomic MySQL transaction.
   */
  async finalizePaidOrder({ order, idempotencyKey, mode, maskedDetail, existingPaymentId }) {
    return this.prisma.$transaction(async (tx) => {
      const payment = existingPaymentId
        ? await tx.payment.update({
            where: { id: existingPaymentId },
            data: { status: "SUCCEEDED" },
          })
        : await tx.payment.create({
            data: {
              orderId: order.id,
              idempotencyKey,
              mode,
              status: "SUCCEEDED",
              amount: order.grandTotal,
              maskedDetail,
            },
          });

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: "PAID" },
        include: { items: { include: { event: true } } },
      });

      await tx.seatHold.updateMany({
        where: { orderId: order.id, status: "ACTIVE" },
        data: { status: "CONSUMED" },
      });

      const bookings = [];
      for (const item of order.items) {
        const booking = await tx.booking.create({
          data: {
            userId: order.userId,
            eventId: item.eventId,
            orderId: order.id,
            tickets: item.tickets,
            priceAtBooking: item.priceAtCheckout,
            totalPrice: item.lineTotal,
            status: "CONFIRMED",
            bookedFor: order.bookedFor,
            attendeeName: order.attendeeName,
            attendeeEmail: order.attendeeEmail,
            attendeePhone: order.attendeePhone,
          },
          include: { event: true },
        });
        bookings.push(booking);
      }

      if (order.couponId) {
        await tx.couponRedemption.create({
          data: {
            couponId: order.couponId,
            userId: order.userId,
            orderId: order.id,
          },
        });
      }

      return { order: updatedOrder, payment, bookings };
    });
  }

  /**
   * Marks payment FAILED, order FAILED, and releases ACTIVE seat holds back to Event.
   */
  async failOrderAndReleaseHolds({ order, idempotencyKey, mode, maskedDetail, failureReason }) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          idempotencyKey,
          mode,
          status: "FAILED",
          amount: order.grandTotal,
          maskedDetail,
          failureReason,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: "FAILED" },
      });

      const activeHolds = await tx.seatHold.findMany({
        where: { orderId: order.id, status: "ACTIVE" },
      });

      for (const hold of activeHolds) {
        await tx.seatHold.update({
          where: { id: hold.id },
          data: { status: "RELEASED" },
        });
        await tx.event.update({
          where: { id: hold.eventId },
          data: { seatsAvailable: { increment: hold.tickets } },
        });
      }

      return payment;
    });
  }
}
