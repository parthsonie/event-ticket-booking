import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";

const PAYMENT_METHODS = [
  "PHONEPE",
  "PAYTM",
  "GOOGLE_PAY",
  "UPI",
  "CARD",
  "NET_BANKING",
  "CASH",
];

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        eventId: z.number().int().positive(),
        tickets: z.number().int().min(1).max(10),
      })
    )
    .min(1, "Cart cannot be empty"),
  bookedFor: z.enum(["SELF", "OTHER"]),
  attendee: z
    .object({
      name: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  couponCode: z.string().nullable().optional(),
  savePhone: z.boolean().optional(),
  paymentMethod: z.enum(PAYMENT_METHODS),
});

export function createCheckoutRouter(checkoutController, authenticate) {
  const router = Router();
  router.use(authenticate);
  router.post("/", validateBody(checkoutSchema), checkoutController.checkout);
  return router;
}

export function createOrderRouter(checkoutController, authenticate) {
  const router = Router();
  router.use(authenticate);
  router.get("/:id", checkoutController.getOrder);
  return router;
}
