import { PrismaClient } from "@prisma/client";

/**
 * Shared PrismaClient instance so the app does not open
 * too many database connections during development or tests.
 */
export const prisma = new PrismaClient();
