import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";

const validateCouponSchema = z.object({
  code: z.string().trim().min(1, "Coupon code is required"),
  items: z
    .array(
      z.object({
        eventId: z.number().int().positive(),
        tickets: z.number().int().min(1).max(10),
      })
    )
    .min(1, "Cart cannot be empty"),
});

const createCouponSchema = z.object({
  code: z.string().trim().min(1),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().int().min(1),
  maxDiscount: z.number().int().min(0).nullable().optional(),
  minOrderAmount: z.number().int().min(0).optional(),
  validFrom: z.string().datetime(),
  validTo: z.string().datetime(),
  totalUsageLimit: z.number().int().min(1).nullable().optional(),
  perUserLimit: z.number().int().min(1).optional(),
  applicableCategories: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

const updateCouponSchema = createCouponSchema.partial();

export function createCouponRouter(couponController, authenticate) {
  const router = Router();
  router.use(authenticate);
  router.post("/validate", validateBody(validateCouponSchema), couponController.validate);
  return router;
}

export function createAdminCouponRouter(couponController, authenticate, requireAdmin) {
  const router = Router();
  router.use(authenticate, requireAdmin);
  router.get("/", couponController.list);
  router.post("/", validateBody(createCouponSchema), couponController.create);
  router.patch("/:id", validateBody(updateCouponSchema), couponController.update);
  return router;
}
