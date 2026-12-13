import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate.js";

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
});

const payOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(1, "idempotencyKey is required"),
  mode: z.enum(["UPI", "CARD", "NETBANKING", "WALLET"]),
  maskedDetail: z.string().optional(),
  simulateOutcome: z.enum(["SUCCEEDED", "FAILED", "PENDING"]).optional(),
});

export function createCheckoutRouter(checkoutController, authenticate) {
  const router = Router();
  router.use(authenticate);
  router.post("/", validateBody(checkoutSchema), checkoutController.checkout);
  return router;
}

export function createOrderRouter(checkoutController, paymentController, authenticate) {
  const router = Router();
  router.use(authenticate);
  router.get("/:id", checkoutController.getOrder);
  router.post("/:id/pay", validateBody(payOrderSchema), paymentController.pay);
  router.get("/:id/payment-status", paymentController.status);
  return router;
}
