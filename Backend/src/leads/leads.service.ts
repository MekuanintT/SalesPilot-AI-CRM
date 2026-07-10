import { Injectable, NotFoundException } from '@nestjs/common';
import { LeadStage } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizationId: string, dto: CreateLeadDto) {
    return this.prisma.lead.create({ data: { ...dto, organizationId } });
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
    await this.findOne(organizationId, id);
    return this.prisma.lead.update({ where: { id }, data: dto });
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
