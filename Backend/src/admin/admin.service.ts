import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateOrgPlanDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  // ----------------------------------------------------------------
  // BOOTSTRAP - one-time promotion of the first platform admin
  // ----------------------------------------------------------------
  async bootstrapAdmin(email: string, secret: string) {
    const expected = this.config.get<string>('adminBootstrapSecret');
    if (!expected) {
      throw new BadRequestException('ADMIN_BOOTSTRAP_SECRET is not set on the server');
    }
    if (secret !== expected) {
      throw new BadRequestException('Invalid bootstrap secret');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('No user found with that email');

    return this.prisma.user.update({
      where: { id: user.id },
      data: { isPlatformAdmin: true },
      select: { id: true, email: true, isPlatformAdmin: true },
    });
  }

  // ----------------------------------------------------------------
  // USERS
  // ----------------------------------------------------------------
  async listUsers(page = 1, pageSize = 50) {
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isPlatformAdmin: true,
          emailVerifiedAt: true,
          createdAt: true,
          _count: { select: { memberships: true } },
        },
      }),
      this.prisma.user.count(),
    ]);
    return { users, total, page, pageSize };
  }

  // ----------------------------------------------------------------
  // ORGANIZATIONS
  // ----------------------------------------------------------------
  async listOrganizations(page = 1, pageSize = 50) {
    const [organizations, total] = await Promise.all([
      this.prisma.organization.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { members: true, deals: true, customers: true } } },
      }),
      this.prisma.organization.count(),
    ]);
    return { organizations, total, page, pageSize };
  }

  async updateOrgPlan(orgId: string, dto: UpdateOrgPlanDto) {
    const org = await this.prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) throw new NotFoundException('Organization not found');

    return this.prisma.organization.update({ where: { id: orgId }, data: { plan: dto.plan } });
  }

  // ----------------------------------------------------------------
  // PAYMENTS (schema is ready even though the Billing/Stripe module isn't built yet)
  // ----------------------------------------------------------------
  async listPayments(page = 1, pageSize = 50) {
    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { organization: { select: { name: true } } },
      }),
      this.prisma.payment.count(),
    ]);
    return { payments, total, page, pageSize };
  }

  // ----------------------------------------------------------------
  // AUDIT LOGS
  // ----------------------------------------------------------------
  async listAuditLogs(page = 1, pageSize = 50) {
    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: { organization: { select: { name: true } }, user: { select: { email: true } } },
      }),
      this.prisma.auditLog.count(),
    ]);
    return { logs, total, page, pageSize };
  }

  // ----------------------------------------------------------------
  // PLATFORM-WIDE STATS (handy overview for the admin dashboard)
  // ----------------------------------------------------------------
  async platformStats() {
    const [userCount, orgCount, dealCount, wonRevenue] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.organization.count(),
      this.prisma.deal.count(),
      this.prisma.deal.aggregate({ where: { status: 'WON' }, _sum: { value: true } }),
    ]);
    return {
      userCount,
      orgCount,
      dealCount,
      totalRevenueWon: Number(wonRevenue._sum.value ?? 0),
    };
  }
}
