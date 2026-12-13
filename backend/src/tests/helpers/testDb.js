import "dotenv/config";
import { PrismaClient } from "@prisma/client";

/**
 * Creates a PrismaClient connected to TEST_DATABASE_URL (never the dev DB).
 */
export function createTestPrisma() {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error("TEST_DATABASE_URL must be set in backend/.env to run integration tests.");
  }

  return new PrismaClient({
    datasources: {
      db: { url: testUrl },
    },
  });
}

/**
 * Clears all rows in foreign-key-safe order before each integration test.
 */
export async function resetDatabase(prisma) {
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.couponRedemption.deleteMany();
  await prisma.seatHold.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.order.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
