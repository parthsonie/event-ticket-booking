import { NotFoundError, TooManyRequestsError, ValidationError } from "../errors/AppError.js";

const MAX_INVALID_ATTEMPTS = 5;
const WINDOW_MS = 60 * 1000;

/**
 * Computes server-side subtotal and unique categories for cart items from MySQL.
 */
async function calculateServerSubtotal(items, eventRepository) {
  let subtotal = 0;
  const categories = new Set();

  for (const item of items) {
    const event = await eventRepository.findById(item.eventId);
    if (!event) {
      throw new NotFoundError(`Event #${item.eventId} was not found.`, "EVENT_NOT_FOUND");
    }
    subtotal += event.ticketPrice * item.tickets;
    categories.add(event.category);
  }

  return { subtotal, categories: Array.from(categories) };
}

/**
 * HTTP controller for Coupon validation (users) and CRUD (admins).
 */
export function createCouponController(couponService, eventRepository) {
  const failedAttempts = new Map();

  function checkRateLimit(userId) {
    const now = Date.now();
    const record = failedAttempts.get(userId);
    if (!record || now - record.windowStart > WINDOW_MS) {
      return;
    }
    if (record.count >= MAX_INVALID_ATTEMPTS) {
      throw new TooManyRequestsError("Too many invalid coupon attempts. Please wait a minute.");
    }
  }

  function recordFailure(userId) {
    const now = Date.now();
    const record = failedAttempts.get(userId);
    if (!record || now - record.windowStart > WINDOW_MS) {
      failedAttempts.set(userId, { count: 1, windowStart: now });
    } else {
      record.count += 1;
    }
  }

  return {
    async validate(req, res, next) {
      try {
        checkRateLimit(req.user.userId);
        const { code, items } = req.body;
        const { subtotal, categories } = await calculateServerSubtotal(items, eventRepository);

        const result = await couponService.validateCoupon({
          code,
          userId: req.user.userId,
          subtotal,
          categories,
        });

        failedAttempts.delete(req.user.userId);
        res.status(200).json({
          coupon: {
            id: result.coupon.id,
            code: result.coupon.code,
            type: result.coupon.type,
            value: result.coupon.value,
          },
          subtotal,
          discountAmount: result.discountAmount,
          grandTotal: result.grandTotal,
        });
      } catch (error) {
        if (!(error instanceof TooManyRequestsError)) {
          recordFailure(req.user.userId);
        }
        next(error);
      }
    },

    async list(_req, res, next) {
      try {
        const coupons = await couponService.listCoupons();
        res.status(200).json({ coupons });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const coupon = await couponService.createCoupon(req.body);
        res.status(201).json({ coupon });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          throw new ValidationError("Coupon id must be a positive integer.");
        }
        const coupon = await couponService.updateCoupon(id, req.body);
        res.status(200).json({ coupon });
      } catch (error) {
        next(error);
      }
    },
  };
}
