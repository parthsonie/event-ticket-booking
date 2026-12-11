/**
 * Prisma-backed repository for Event database operations.
 * All MySQL/Prisma queries for events live here.
 */
export class PrismaEventRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async findByCode(eventCode) {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findById(id) {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async create(data) {
    return this.prisma.event.create({ data });
  }

  async findUpcoming(now) {
    return this.prisma.event.findMany({
      where: { startsAt: { gt: now } },
      orderBy: { startsAt: "asc" },
    });
  }

  async search(filters, now) {
    const startsAtFilter = { gt: now };
    if (filters.from) startsAtFilter.gte = filters.from;
    if (filters.to) startsAtFilter.lte = filters.to;

    const priceFilter = {};
    if (filters.minPrice !== undefined) priceFilter.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) priceFilter.lte = filters.maxPrice;

    const where = { startsAt: startsAtFilter };
    if (filters.name) where.name = { contains: filters.name };
    if (filters.venue) where.venue = { contains: filters.venue };
    if (filters.category) where.category = filters.category.toLowerCase();
    if (Object.keys(priceFilter).length > 0) where.ticketPrice = priceFilter;

    return this.prisma.event.findMany({
      where,
      orderBy: { startsAt: "asc" },
    });
  }

  async update(id, data) {
    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async hasBookings(id) {
    const count = await this.prisma.booking.count({
      where: { eventId: id, status: "CONFIRMED" },
    });
    return count > 0;
  }

  async deleteById(id) {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id, seatsToAdd) {
    const existing = await this.findById(id);
    if (!existing) return null;

    return this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seatsToAdd },
      },
    });
  }
}
