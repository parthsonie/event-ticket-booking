import { AppError, ConflictError, ForbiddenError, NotFoundError } from "../errors/AppError.js";

/**
 * Handles idempotent order payments via a pluggable PaymentProvider.
 */
export class PaymentService {
  constructor({ orderRepository, paymentProvider }) {
    this.orderRepository = orderRepository;
    this.paymentProvider = paymentProvider;
  }

  async payOrder({ orderId, userId, idempotencyKey, mode, maskedDetail, simulateOutcome }) {
    // 1. Check idempotency key first so double-clicks / retries never double-charge.
    const existingPayment = await this.orderRepository.findPaymentByIdempotencyKey(idempotencyKey);
    if (existingPayment) {
      if (existingPayment.orderId !== orderId) {
        throw new ConflictError("Idempotency key already used for another order.");
      }
      const existingOrder = await this.orderRepository.findOrderById(orderId);
      if (existingOrder.userId !== userId) {
        throw new ForbiddenError("You can only pay for your own orders.");
      }
      return {
        order: existingOrder,
        payment: existingPayment,
        bookings: existingOrder.bookings || [],
        httpStatus: existingPayment.status === "PENDING" ? 202 : 200,
      };
    }

    // 2. Release expired holds, then verify order ownership and state.
    await this.orderRepository.releaseExpiredHolds(new Date());
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.", "ORDER_NOT_FOUND");
    }
    if (order.userId !== userId) {
      throw new ForbiddenError("You can only pay for your own orders.");
    }
    if (order.status === "EXPIRED" || new Date(order.expiresAt) <= new Date()) {
      throw new ConflictError("Your seat hold has expired. Please refresh your cart.", "ORDER_EXPIRED");
    }
    if (order.status === "PAID") {
      throw new ConflictError("This order has already been paid.", "ORDER_ALREADY_PAID");
    }
    if (order.status !== "PENDING_PAYMENT") {
      throw new ConflictError("This order can no longer be paid.", "ORDER_NOT_PAYABLE");
    }

    // 3. Call the Strategy PaymentProvider (never stores raw card/PIN data).
    const gatewayResult = await this.paymentProvider.processPayment({
      amount: order.grandTotal,
      mode,
      maskedDetail,
      simulateOutcome,
    });

    if (gatewayResult.status === "FAILED") {
      await this.orderRepository.failOrderAndReleaseHolds({
        order,
        idempotencyKey,
        mode,
        maskedDetail,
        failureReason: gatewayResult.failureReason,
      });
      throw new AppError(402, "PAYMENT_FAILED", gatewayResult.failureReason || "Payment declined.");
    }

    if (gatewayResult.status === "PENDING") {
      const payment = await this.orderRepository.createPendingPayment({
        orderId: order.id,
        idempotencyKey,
        mode,
        amount: order.grandTotal,
        maskedDetail,
      });
      return { order, payment, bookings: [], httpStatus: 202 };
    }

    const finalized = await this.orderRepository.finalizePaidOrder({
      order,
      idempotencyKey,
      mode,
      maskedDetail,
    });

    return { ...finalized, httpStatus: 200 };
  }

  async checkPaymentStatus({ orderId, userId }) {
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.", "ORDER_NOT_FOUND");
    }
    if (order.userId !== userId) {
      throw new ForbiddenError("You can only view your own orders.");
    }

    const pendingPayment = (order.payments || []).find((p) => p.status === "PENDING");
    if (order.status === "PENDING_PAYMENT" && pendingPayment) {
      const resolved = await this.paymentProvider.checkPendingStatus();
      if (resolved.status === "SUCCEEDED") {
        return this.orderRepository.finalizePaidOrder({
          order,
          idempotencyKey: pendingPayment.idempotencyKey,
          mode: pendingPayment.mode,
          maskedDetail: pendingPayment.maskedDetail,
          existingPaymentId: pendingPayment.id,
        });
      }
    }

    return {
      order,
      payment: order.payments?.[order.payments.length - 1] || null,
      bookings: order.bookings || [],
    };
  }
}
