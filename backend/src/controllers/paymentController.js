import { ValidationError } from "../errors/AppError.js";

function parseOrderId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Order id must be a positive integer.");
  }
  return id;
}

/**
 * HTTP controller for Order payment and payment-status polling.
 */
export function createPaymentController(paymentService) {
  return {
    async pay(req, res, next) {
      try {
        const orderId = parseOrderId(req.params.id);
        const result = await paymentService.payOrder({
          orderId,
          userId: req.user.userId,
          ...req.body,
        });
        res.status(result.httpStatus).json({
          order: result.order,
          payment: result.payment,
          bookings: result.bookings,
        });
      } catch (error) {
        next(error);
      }
    },

    async status(req, res, next) {
      try {
        const orderId = parseOrderId(req.params.id);
        const result = await paymentService.checkPaymentStatus({
          orderId,
          userId: req.user.userId,
        });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
