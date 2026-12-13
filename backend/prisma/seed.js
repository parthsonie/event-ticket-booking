import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

function buildSampleEvents() {
  const now = Date.now();
  return [
    {
      eventCode: "CON-ROCK-27",
      name: "Midnight Neon Rock Fest",
      venue: "NSCI Dome, Mumbai",
      category: "concert",
      startsAt: new Date(now + 4 * DAY_MS),
      ticketPrice: 150000, // ₹1,500
      seatsAvailable: 85,
    },
    {
      eventCode: "CONF-JS-27",
      name: "CraftCode India Summit",
      venue: "BIEC Hall, Bengaluru",
      category: "conference",
      startsAt: new Date(now + 9 * DAY_MS),
      ticketPrice: 299900, // ₹2,999
      seatsAvailable: 42,
    },
    {
      eventCode: "SPO-DERBY-27",
      name: "Super League Night Derby",
      venue: "JLN Stadium, New Delhi",
      category: "sports",
      startsAt: new Date(now + 6 * DAY_MS),
      ticketPrice: 95000, // ₹950
      seatsAvailable: 120,
    },
    {
      eventCode: "THE-HAMLET-27",
      name: "Hamlet: After Hours",
      venue: "Prithvi Theatre, Mumbai",
      category: "theatre",
      startsAt: new Date(now + 12 * DAY_MS),
      ticketPrice: 120000, // ₹1,200
      seatsAvailable: 14,
    },
    {
      eventCode: "CON-JAZZ-27",
      name: "Velvet Brass & Jazz Night",
      venue: "Kala Ghoda Courtyard, Pune",
      category: "concert",
      startsAt: new Date(now + 15 * DAY_MS),
      ticketPrice: 80000, // ₹800
      seatsAvailable: 5,
    },
    {
      eventCode: "THE-SOLDOUT-27",
      name: "The Midnight Improv Gala",
      venue: "Ranga Shankara, Bengaluru",
      category: "theatre",
      startsAt: new Date(now + 3 * DAY_MS),
      ticketPrice: 70000, // ₹700
      seatsAvailable: 0,
    },
  ];
}

/**
 * Seeds the initial ADMIN user and sample upcoming events.
 * Safe to run multiple times (uses upsert on email and eventCode).
 */
async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  const password = process.env.ADMIN_PASSWORD || "Admin123!";
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Admin",
      email,
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`Admin user ready: ${admin.email} (id=${admin.id})`);

  const sampleEvents = buildSampleEvents();
  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Sample events ready: ${sampleEvents.length} events seeded.`);

  const now = Date.now();
  const demoCoupons = [
    {
      code: "ENCORE10",
      type: "PERCENT",
      value: 10,
      maxDiscount: 30000, // ₹300 cap
      minOrderAmount: 0,
      validFrom: new Date(now - DAY_MS),
      validTo: new Date(now + 60 * DAY_MS),
      totalUsageLimit: 500,
      perUserLimit: 3,
      applicableCategories: null,
      active: true,
    },
    {
      code: "FLAT200",
      type: "FLAT",
      value: 20000, // ₹200 off
      maxDiscount: null,
      minOrderAmount: 100000, // ₹1,000 min
      validFrom: new Date(now - DAY_MS),
      validTo: new Date(now + 60 * DAY_MS),
      totalUsageLimit: 200,
      perUserLimit: 2,
      applicableCategories: null,
      active: true,
    },
    {
      code: "CONCERT500",
      type: "FLAT",
      value: 50000, // ₹500 off concerts
      maxDiscount: null,
      minOrderAmount: 150000,
      validFrom: new Date(now - DAY_MS),
      validTo: new Date(now + 60 * DAY_MS),
      totalUsageLimit: 100,
      perUserLimit: 1,
      applicableCategories: "concert",
      active: true,
    },
  ];

  for (const coupon of demoCoupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {},
      create: coupon,
    });
  }

  console.log(`Demo coupons ready: ${demoCoupons.map((c) => c.code).join(", ")}.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
