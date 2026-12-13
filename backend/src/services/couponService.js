import { ConflictError, NotFoundError, ValidationError } from "../errors/AppError.js";

function normalizeCode(code) {
  return String(code || "").trim().toUpperCase();
}

/**
 * Calculates integer paise discount (round half up) and ensures
 * discount never exceeds `subtotal` and grandTotal never drops below 0.
 */
function calculateDiscount(coupon, subtotal) {
  let discount = 0;

  if (coupon.type === "PERCENT") {
    discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = coupon.value;
  }

  // BUSINESS RULE: Discount never exceeds subtotal; grandTotal never below 0.
  return Math.min(Math.max(0, discount), subtotal);
}

/**
 * Handles coupon validation, discount calculation, and admin coupon CRUD.
 */
export class CouponService {
  constructor(couponRepository) {
    this.couponRepository = couponRepository;
  }

  /**
   * Validates a coupon against date window, active flag, categories, minOrderAmount,
   * totalUsageLimit, and perUserLimit, then returns `{ coupon, discountAmount, grandTotal }`.
   */
  async validateCoupon({ code, userId, subtotal, categories = [] }) {
    const normalized = normalizeCode(code);
    const coupon = await this.couponRepository.findByCode(normalized);

    if (!coupon) {
      throw new NotFoundError(`Coupon "${normalized}" was not found.`, "COUPON_NOT_FOUND");
    }

    if (!coupon.active) {
      throw new ConflictError("This coupon is currently inactive.", "COUPON_INACTIVE");
    }

    const now = new Date();
    if (now < new Date(coupon.validFrom)) {
      throw new ConflictError("This coupon is not valid yet.", "COUPON_NOT_YET_VALID");
    }
    if (now > new Date(coupon.validTo)) {
      throw new ConflictError("This coupon has expired.", "COUPON_EXPIRED");
    }

    // BUSINESS RULE: Restrict to applicable categories if configured.
    if (coupon.applicableCategories) {
      const allowed = coupon.applicableCategories
        .split(",")
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      const matches = categories.some((c) => allowed.includes(String(c).toLowerCase()));
      if (!matches) {
        throw new ConflictError(
          `This coupon only applies to: ${allowed.join(", ")}.`,
          "COUPON_NOT_APPLICABLE"
        );
      }
    }

    // BUSINESS RULE: Enforce minimum order subtotal (in paise).
    if (subtotal < coupon.minOrderAmount) {
      throw new ConflictError(
        `Minimum order of ₹${(coupon.minOrderAmount / 100).toFixed(0)} required for this coupon.`,
        "COUPON_MIN_ORDER_NOT_MET"
      );
    }

    // BUSINESS RULE: Count redemptions only from paid orders.
    if (coupon.totalUsageLimit !== null && coupon.totalUsageLimit !== undefined) {
      const totalUsed = await this.couponRepository.countTotalRedemptions(coupon.id);
      if (totalUsed >= coupon.totalUsageLimit) {
        throw new ConflictError("This coupon has reached its usage limit.", "COUPON_USAGE_LIMIT_REACHED");
      }
    }

    const userUsed = await this.couponRepository.countUserRedemptions(coupon.id, userId);
    if (userUsed >= coupon.perUserLimit) {
      throw new ConflictError("You have already used this coupon.", "COUPON_USER_LIMIT_REACHED");
    }

    const discountAmount = calculateDiscount(coupon, subtotal);
    const grandTotal = subtotal - discountAmount;

    return { coupon, discountAmount, grandTotal };
  }

  async listCoupons() {
    return this.couponRepository.findAll();
  }

  async createCoupon(input) {
    const code = normalizeCode(input.code);
    if (!code) {
      throw new ValidationError("Coupon code is required.");
    }

    const existing = await this.couponRepository.findByCode(code);
    if (existing) {
      throw new ConflictError(`Coupon "${code}" already exists.`, "COUPON_CODE_TAKEN");
    }

    return this.couponRepository.create({
      code,
      type: input.type,
      value: input.value,
      maxDiscount: input.maxDiscount ?? null,
      minOrderAmount: input.minOrderAmount ?? 0,
      validFrom: new Date(input.validFrom),
      validTo: new Date(input.validTo),
      totalUsageLimit: input.totalUsageLimit ?? null,
      perUserLimit: input.perUserLimit ?? 1,
      applicableCategories: input.applicableCategories
        ? input.applicableCategories.trim().toLowerCase()
        : null,
      active: input.active ?? true,
    });
  }

  async updateCoupon(id, input) {
    const existing = await this.couponRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("Coupon not found.", "COUPON_NOT_FOUND");
    }
    return this.couponRepository.update(id, input);
  }
}
