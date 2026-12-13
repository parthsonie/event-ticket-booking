/**
 * Prisma-backed repository for User database operations.
 * Services call this instead of touching Prisma directly.
 */
export class PrismaUserRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async findByEmail(email) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create({ name, email, passwordHash, role }) {
    return this.prisma.user.create({
      data: { name, email, passwordHash, role },
    });
  }
}
