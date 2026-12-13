import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../errors/AppError.js";

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TICKETS_PER_EVENT = 10;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Strips spaces/dashes and optional +91 prefix, then validates 10-digit Indian mobile.
 */
export function normalizeIndianPhone(rawPhone) {
  const cleaned = String(rawPhone || "")
    .replace(/[\s-]/g, "")
    .replace(/^\+91/, "");

  if (!INDIAN_MOBILE_REGEX.test(cleaned)) {
    throw new ValidationError("Please enter a valid 10-digit Indian mobile number.");
  }
  return cleaned;
}

/**
 * Merges duplicate event lines in the cart and validates ticket quantities.
 */
function mergeCartItems(items) {
  const countsByEvent = new Map();

  for (const item of items) {
    if (!Number.isInteger(item.tickets) || item.tickets < 1) {
      throw new ValidationError("Tickets must be a whole number of at least 1.");
    }
    const nextCount = (countsByEvent.get(item.eventId) || 0) + item.tickets;
    if (nextCount > MAX_TICKETS_PER_EVENT) {
      throw new ValidationError(`Maximum ${MAX_TICKETS_PER_EVENT} tickets per event per order.`);
    }
    countsByEvent.set(item.eventId, nextCount);
  }

  return Array.from(countsByEvent.entries()).map(([eventId, tickets]) => ({ eventId, tickets }));
}

/**
 * Handles checkout validation, server-side totals, attendee identity, and seat holds.
 */
export class CheckoutService {
  constructor({ orderRepository, eventRepository, userRepository, couponService }) {
    this.orderRepository = orderRepository;
    this.eventRepository = eventRepository;
    this.userRepository = userRepository;
    this.couponService = couponService;
  }

  async createCheckout({ userId, items, bookedFor, attendee = {}, couponCode, savePhone = false }) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ValidationError("Your cart is empty.");
    }

    // Lazily release any expired seat holds before checking availability.
    await this.orderRepository.releaseExpiredHolds(new Date());

    const mergedItems = mergeCartItems(items);
    const now = new Date();

    let subtotal = 0;
    const categories = [];
    const itemsWithPrices = [];

    for (const item of mergedItems) {
      const event = await this.eventRepository.findById(item.eventId);
      if (!event) {
        throw new NotFoundError(`Event #${item.eventId} was not found.`, "EVENT_NOT_FOUND");
      }

      // BUSINESS RULE: Past or already-started events cannot be booked.
      if (new Date(event.startsAt) <= now) {
        throw new ConflictError(
          `${event.name} has already started and cannot be booked.`,
          "EVENT_ALREADY_STARTED"
        );
      }

      // BUSINESS RULE: Always use current server ticketPrice, never trust client totals.
      const lineTotal = event.ticketPrice * item.tickets;
      subtotal += lineTotal;
      categories.push(event.category);
      itemsWithPrices.push({
        eventId: event.id,
        eventName: event.name,
        tickets: item.tickets,
        priceAtCheckout: event.ticketPrice,
        lineTotal,
      });
    }

    let couponId = null;
    let couponCodeSnapshot = null;
    let discountAmount = 0;
    let grandTotal = subtotal;

    if (couponCode && String(couponCode).trim() !== "") {
      const couponResult = await this.couponService.validateCoupon({
        code: couponCode,
        userId,
        subtotal,
        categories,
      });
      couponId = couponResult.coupon.id;
      couponCodeSnapshot = couponResult.coupon.code;
      discountAmount = couponResult.discountAmount;
      grandTotal = couponResult.grandTotal;
    }

    const attendeeDetails = await this.resolveAttendee({ userId, bookedFor, attendee });
    const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);

    return this.orderRepository.createCheckoutOrderWithHolds({
      userId,
      itemsWithPrices,
      subtotal,
      discountAmount,
      grandTotal,
      couponId,
      couponCodeSnapshot,
      bookedFor,
      ...attendeeDetails,
      expiresAt,
      savePhone,
    });
  }

  async resolveAttendee({ userId, bookedFor, attendee }) {
    if (bookedFor === "SELF") {
      // BUSINESS RULE: For SELF bookings, server always pulls identity from authenticated User.
      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundError("User account not found.");
      }
      const phone = normalizeIndianPhone(user.phone || attendee.phone);
      return {
        attendeeName: user.name,
        attendeeEmail: user.email,
        attendeePhone: phone,
      };
    }

    const name = String(attendee.name || "").trim();
    const email = String(attendee.email || "").trim().toLowerCase();
    if (!name) throw new ValidationError("Attendee name is required.");
    if (!email || !email.includes("@")) throw new ValidationError("Valid attendee email is required.");

    return {
      attendeeName: name,
      attendeeEmail: email,
      attendeePhone: normalizeIndianPhone(attendee.phone),
    };
  }

  async getOrderReceipt({ orderId, userId }) {
    await this.orderRepository.releaseExpiredHolds(new Date());
    const order = await this.orderRepository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundError("Order not found.", "ORDER_NOT_FOUND");
    }
    if (order.userId !== userId) {
      throw new ForbiddenError("You can only view your own orders.");
    }
    return order;
  }
}
