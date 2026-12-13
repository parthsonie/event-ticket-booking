/**
 * Prisma-backed repository for Coupon and CouponRedemption queries.
 */
export class PrismaCouponRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async findByCode(code) {
    return this.prisma.coupon.findUnique({ where: { code } });
  }

  async findById(id) {
    return this.prisma.coupon.findUnique({ where: { id } });
  }

  async findAll() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  }

  async create(data) {
    return this.prisma.coupon.create({ data });
  }

  async update(id, data) {
    return this.prisma.coupon.update({ where: { id }, data });
  }

  async countTotalRedemptions(couponId) {
    return this.prisma.couponRedemption.count({ where: { couponId } });
  }

  async countUserRedemptions(couponId, userId) {
    return this.prisma.couponRedemption.count({ where: { couponId, userId } });
  }
}
