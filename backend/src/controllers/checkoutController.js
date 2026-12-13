import { ValidationError } from "../errors/AppError.js";

function parseOrderId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Order id must be a positive integer.");
  }
  return id;
}

/**
 * HTTP controller for checkout and order receipt endpoints.
 */
export function createCheckoutController(checkoutService) {
  return {
    async checkout(req, res, next) {
      try {
        const order = await checkoutService.createCheckout({
          userId: req.user.userId,
          ...req.body,
        });
        res.status(201).json({ order });
      } catch (error) {
        next(error);
      }
    },

    async getOrder(req, res, next) {
      try {
        const orderId = parseOrderId(req.params.id);
        const order = await checkoutService.getOrderReceipt({
          orderId,
          userId: req.user.userId,
        });
        res.status(200).json({ order });
      } catch (error) {
        next(error);
      }
    },
  };
}
