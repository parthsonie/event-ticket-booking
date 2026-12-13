import { describe, it, expect, beforeEach } from "vitest";
import { CouponService } from "../../services/couponService.js";
import { ConflictError, NotFoundError } from "../../errors/AppError.js";

/**
 * In-memory fake CouponRepository for unit testing CouponService
 * without touching MySQL (Dependency Inversion Principle).
 */
function createFakeCouponRepository(initialCoupons = []) {
  const coupons = initialCoupons.map((c) => ({ ...c }));
  const redemptions = [];
  let nextId = coupons.length + 1;

  return {
    _redemptions: redemptions,
    async findByCode(code) {
      return coupons.find((c) => c.code === code) || null;
    },
    async findById(id) {
      return coupons.find((c) => c.id === id) || null;
    },
    async findAll() {
      return [...coupons];
    },
    async create(data) {
      const coupon = { id: nextId++, active: true, ...data, createdAt: new Date() };
      coupons.push(coupon);
      return coupon;
    },
    async update(id, data) {
      const index = coupons.findIndex((c) => c.id === id);
      if (index === -1) return null;
      coupons[index] = { ...coupons[index], ...data };
      return coupons[index];
    },
    async countTotalRedemptions(couponId) {
      return redemptions.filter((r) => r.couponId === couponId).length;
    },
    async countUserRedemptions(couponId, userId) {
      return redemptions.filter((r) => r.couponId === couponId && r.userId === userId).length;
    },
  };
}

describe("CouponService", () => {
  const day = 24 * 60 * 60 * 1000;
  const past = new Date(Date.now() - 5 * day);
  const future = new Date(Date.now() + 10 * day);

  let repo;
  let service;

  beforeEach(() => {
    repo = createFakeCouponRepository([
      {
        id: 1,
        code: "ENCORE10",
        type: "PERCENT",
        value: 10,
        maxDiscount: 30000, // ₹300 cap
        minOrderAmount: 0,
        validFrom: past,
        validTo: future,
        totalUsageLimit: 100,
        perUserLimit: 1,
        applicableCategories: null,
        active: true,
      },
      {
        id: 2,
        code: "FLAT500",
        type: "FLAT",
        value: 50000, // ₹500
        maxDiscount: null,
        minOrderAmount: 100000, // ₹1,000 min
        validFrom: past,
        validTo: future,
        totalUsageLimit: 1,
        perUserLimit: 1,
        applicableCategories: "concert",
        active: true,
      },
    ]);
    service = new CouponService(repo);
  });

  it("calculates PERCENT discount with round-half-up and respects maxDiscount cap", async () => {
    // 10% of 500000 (₹5,000) = 50000, capped at 30000 (₹300)
    const result = await service.validateCoupon({
      code: " encore10 ",
      userId: 1,
      subtotal: 500000,
      categories: ["concert"],
    });

    expect(result.coupon.code).toBe("ENCORE10");
    expect(result.discountAmount).toBe(30000);
    expect(result.grandTotal).toBe(470000);
  });

  it("caps FLAT discount at subtotal so grandTotal never drops below 0", async () => {
    await repo.create({
      code: "HUGE999",
      type: "FLAT",
      value: 900000,
      maxDiscount: null,
      minOrderAmount: 0,
      validFrom: past,
      validTo: future,
      totalUsageLimit: null,
      perUserLimit: 1,
      applicableCategories: null,
      active: true,
    });

    const result = await service.validateCoupon({
      code: "HUGE999",
      userId: 1,
      subtotal: 150000,
      categories: ["sports"],
    });

    expect(result.discountAmount).toBe(150000);
    expect(result.grandTotal).toBe(0);
  });

  it("rejects missing, inactive, not-yet-valid, and expired coupons with clear error codes", async () => {
    await expect(
      service.validateCoupon({ code: "NOPE", userId: 1, subtotal: 200000, categories: ["concert"] })
    ).rejects.toThrow(NotFoundError);

    await repo.update(1, { active: false });
    await expect(
      service.validateCoupon({ code: "ENCORE10", userId: 1, subtotal: 200000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_INACTIVE" });

    await repo.create({
      code: "FUTURE",
      type: "FLAT",
      value: 10000,
      minOrderAmount: 0,
      validFrom: new Date(Date.now() + 2 * day),
      validTo: future,
      perUserLimit: 1,
      active: true,
    });
    await expect(
      service.validateCoupon({ code: "FUTURE", userId: 1, subtotal: 200000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_NOT_YET_VALID" });

    await repo.create({
      code: "OLD",
      type: "FLAT",
      value: 10000,
      minOrderAmount: 0,
      validFrom: past,
      validTo: new Date(Date.now() - 1000),
      perUserLimit: 1,
      active: true,
    });
    await expect(
      service.validateCoupon({ code: "OLD", userId: 1, subtotal: 200000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_EXPIRED" });
  });

  it("enforces minOrderAmount, applicableCategories, totalUsageLimit, and perUserLimit", async () => {
    // Min order not met
    await expect(
      service.validateCoupon({ code: "FLAT500", userId: 1, subtotal: 50000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_MIN_ORDER_NOT_MET" });

    // Category mismatch
    await expect(
      service.validateCoupon({ code: "FLAT500", userId: 1, subtotal: 200000, categories: ["sports"] })
    ).rejects.toMatchObject({ code: "COUPON_NOT_APPLICABLE" });

    // Per-user limit reached
    repo._redemptions.push({ couponId: 1, userId: 7 });
    await expect(
      service.validateCoupon({ code: "ENCORE10", userId: 7, subtotal: 200000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_USER_LIMIT_REACHED" });

    // Total usage limit reached
    repo._redemptions.push({ couponId: 2, userId: 99 });
    await expect(
      service.validateCoupon({ code: "FLAT500", userId: 8, subtotal: 200000, categories: ["concert"] })
    ).rejects.toMatchObject({ code: "COUPON_USAGE_LIMIT_REACHED" });
  });

  it("admin createCoupon normalizes code and rejects duplicates", async () => {
    const created = await service.createCoupon({
      code: " welcome20 ",
      type: "PERCENT",
      value: 20,
      validFrom: past,
      validTo: future,
    });
    expect(created.code).toBe("WELCOME20");

    await expect(
      service.createCoupon({
        code: "WELCOME20",
        type: "PERCENT",
        value: 20,
        validFrom: past,
        validTo: future,
      })
    ).rejects.toThrow(ConflictError);
  });
});
