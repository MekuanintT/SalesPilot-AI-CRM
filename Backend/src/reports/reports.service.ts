import { Injectable } from '@nestjs/common';
import { LeadStage, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  // ----------------------------------------------------------------
  // REVENUE (won deals, grouped by month)
  // ----------------------------------------------------------------
  async revenue(organizationId: string, months = 6) {
    const since = new Date();
    since.setMonth(since.getMonth() - months);
    since.setDate(1);
    since.setHours(0, 0, 0, 0);

    const deals = await this.prisma.deal.findMany({
      where: { organizationId, status: 'WON', closedAt: { gte: since } },
      select: { value: true, closedAt: true, currency: true },
    });

    const byMonth = new Map<string, { revenue: number; count: number }>();
    for (const deal of deals) {
      const key = deal.closedAt!.toISOString().slice(0, 7); // "YYYY-MM"
      const existing = byMonth.get(key) ?? { revenue: 0, count: 0 };
      existing.revenue += Number(deal.value);
      existing.count += 1;
      byMonth.set(key, existing);
    }

    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({ month, ...data }));
  }

  // ----------------------------------------------------------------
  // CONVERSION FUNNEL (lead stages)
  // ----------------------------------------------------------------
  async conversion(organizationId: string) {
    const counts = await this.prisma.lead.groupBy({
      by: ['stage'],
      where: { organizationId },
      _count: true,
    });

    const countByStage = new Map(counts.map((c) => [c.stage, c._count]));
    const funnelOrder: LeadStage[] = [
      LeadStage.NEW,
      LeadStage.CONTACTED,
      LeadStage.QUALIFIED,
      LeadStage.PROPOSAL,
      LeadStage.NEGOTIATION,
      LeadStage.WON,
    ];

    const totalLeads = counts.reduce((sum, c) => sum + c._count, 0);
    const wonCount = countByStage.get(LeadStage.WON) ?? 0;
    const lostCount = countByStage.get(LeadStage.LOST) ?? 0;

    return {
      totalLeads,
      funnel: funnelOrder.map((stage) => ({ stage, count: countByStage.get(stage) ?? 0 })),
      lostCount,
      overallConversionRate: totalLeads > 0 ? Number(((wonCount / totalLeads) * 100).toFixed(1)) : 0,
    };
  }

  // ----------------------------------------------------------------
  // PERFORMANCE (per rep: deals won, revenue, tasks completed)
  // ----------------------------------------------------------------
  async performance(organizationId: string) {
    const [wonDeals, completedTasks, members] = await Promise.all([
      this.prisma.deal.groupBy({
        by: ['assignedUserId'],
        where: { organizationId, status: 'WON', assignedUserId: { not: null } },
        _sum: { value: true },
        _count: true,
      }),
      this.prisma.task.groupBy({
        by: ['assignedUserId'],
        where: { organizationId, status: TaskStatus.DONE, assignedUserId: { not: null } },
        _count: true,
      }),
      this.prisma.member.findMany({
        where: { organizationId },
        include: { user: true },
      }),
    ]);

    const revenueByUser = new Map(wonDeals.map((d) => [d.assignedUserId, Number(d._sum.value ?? 0)]));
    const dealsWonByUser = new Map(wonDeals.map((d) => [d.assignedUserId, d._count]));
    const tasksDoneByUser = new Map(completedTasks.map((t) => [t.assignedUserId, t._count]));

    return members.map((m) => ({
      userId: m.userId,
      name: `${m.user.firstName ?? ''} ${m.user.lastName ?? ''}`.trim() || m.user.email,
      role: m.role,
      revenueWon: revenueByUser.get(m.userId) ?? 0,
      dealsWon: dealsWonByUser.get(m.userId) ?? 0,
      tasksCompleted: tasksDoneByUser.get(m.userId) ?? 0,
    }));
  }

  // ----------------------------------------------------------------
  // TEAM RANKING (performance, sorted by revenue)
  // ----------------------------------------------------------------
  async teamRanking(organizationId: string) {
    const performance = await this.performance(organizationId);
    return performance
      .sort((a, b) => b.revenueWon - a.revenueWon)
      .map((entry, index) => ({ rank: index + 1, ...entry }));
  }

  // ----------------------------------------------------------------
  // CSV EXPORT
  // ----------------------------------------------------------------
  async exportCsv(organizationId: string, type: 'deals' | 'leads' | 'customers'): Promise<{ filename: string; csv: string }> {
    if (type === 'deals') {
      const deals = await this.prisma.deal.findMany({
        where: { organizationId },
        include: { stage: true, customer: true, assignedUser: true },
        orderBy: { createdAt: 'desc' },
      });
      const rows = deals.map((d) => ({
        Title: d.title,
        Value: d.value.toString(),
        Currency: d.currency,
        Stage: d.stage.name,
        Status: d.status,
        Customer: d.customer?.name ?? '',
        AssignedTo: d.assignedUser?.email ?? '',
        CreatedAt: d.createdAt.toISOString(),
        ClosedAt: d.closedAt?.toISOString() ?? '',
      }));
      return { filename: 'deals.csv', csv: this.toCsv(rows) };
    }

    if (type === 'leads') {
      const leads = await this.prisma.lead.findMany({
        where: { organizationId },
        include: { contact: true, company: true, assignedUser: true },
        orderBy: { createdAt: 'desc' },
      });
      const rows = leads.map((l) => ({
        Contact: l.contact ? `${l.contact.firstName} ${l.contact.lastName ?? ''}`.trim() : '',
        Company: l.company?.name ?? '',
        Stage: l.stage,
        Priority: l.priority,
        DealValue: l.dealValue?.toString() ?? '',
        Source: l.source ?? '',
        AssignedTo: l.assignedUser?.email ?? '',
        CreatedAt: l.createdAt.toISOString(),
      }));
      return { filename: 'leads.csv', csv: this.toCsv(rows) };
    }

    const customers = await this.prisma.customer.findMany({
      where: { organizationId },
      include: { company: true },
      orderBy: { createdAt: 'desc' },
    });
    const rows = customers.map((c) => ({
      Name: c.name,
      Email: c.email ?? '',
      Phone: c.phone ?? '',
      Company: c.company?.name ?? '',
      Tags: c.tags.join('; '),
      CreatedAt: c.createdAt.toISOString(),
    }));
    return { filename: 'customers.csv', csv: this.toCsv(rows) };
  }

  private toCsv(rows: Record<string, string>[]): string {
    if (rows.length === 0) return '';
    const headers = Object.keys(rows[0]);
    const escape = (value: string) =>
      /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

    const lines = [
      headers.join(','),
      ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(',')),
    ];
    return lines.join('\n');
  }
}
