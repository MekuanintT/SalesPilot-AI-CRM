import { Injectable, NotFoundException } from '@nestjs/common';
import { LeadStage, NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(organizationId: string, dto: CreateLeadDto) {
    const lead = await this.prisma.lead.create({ data: { ...dto, organizationId } });

    if (lead.assignedUserId) {
      await this.notificationsService.create({
        organizationId,
        userId: lead.assignedUserId,
        type: NotificationType.LEAD_ASSIGNED,
        title: 'New lead assigned to you',
        body: lead.source ? `Source: ${lead.source}` : undefined,
      });
    }

    return lead;
  }

  findAll(organizationId: string, filters: { stage?: LeadStage; assignedUserId?: string } = {}) {
    return this.prisma.lead.findMany({
      where: {
        organizationId,
        ...(filters.stage ? { stage: filters.stage } : {}),
        ...(filters.assignedUserId ? { assignedUserId: filters.assignedUserId } : {}),
      },
      include: { contact: true, company: true, assignedUser: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Leads grouped by stage, ready to render as Kanban columns. */
  async board(organizationId: string) {
    const leads = await this.findAll(organizationId);
    const columns: Record<string, typeof leads> = {};
    for (const stage of Object.values(LeadStage)) columns[stage] = [];
    for (const lead of leads) columns[lead.stage].push(lead);
    return columns;
  }

  async findOne(organizationId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, organizationId },
      include: { contact: true, company: true, assignedUser: true, deals: true },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async update(organizationId: string, id: string, dto: UpdateLeadDto) {
    const existing = await this.findOne(organizationId, id);
    const updated = await this.prisma.lead.update({ where: { id }, data: dto });

    if (dto.assignedUserId && dto.assignedUserId !== existing.assignedUserId) {
      await this.notificationsService.create({
        organizationId,
        userId: dto.assignedUserId,
        type: NotificationType.LEAD_ASSIGNED,
        title: 'Lead assigned to you',
      });
    }

    return updated;
  }

  async updateStage(organizationId: string, id: string, stage: LeadStage) {
    await this.findOne(organizationId, id);
    return this.prisma.lead.update({ where: { id }, data: { stage } });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.lead.delete({ where: { id } });
    return { success: true };
  }
}
