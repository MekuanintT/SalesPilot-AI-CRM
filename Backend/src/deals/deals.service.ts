import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

@Injectable()
export class DealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(organizationId: string, dto: CreateDealDto) {
    await this.assertStageBelongsToPipeline(dto.pipelineId, dto.stageId, organizationId);
    return this.prisma.deal.create({ data: { ...dto, organizationId } });
  }

  findAll(organizationId: string, filters: { pipelineId?: string; assignedUserId?: string } = {}) {
    return this.prisma.deal.findMany({
      where: {
        organizationId,
        ...(filters.pipelineId ? { pipelineId: filters.pipelineId } : {}),
        ...(filters.assignedUserId ? { assignedUserId: filters.assignedUserId } : {}),
      },
      include: { stage: true, customer: true, lead: true, assignedUser: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Deals grouped by stage for a given pipeline, ready to render as Kanban columns. */
  async board(organizationId: string, pipelineId: string) {
    const pipeline = await this.prisma.pipeline.findFirst({
      where: { id: pipelineId, organizationId },
      include: { stages: { orderBy: { order: 'asc' } } },
    });
    if (!pipeline) throw new NotFoundException('Pipeline not found');

    const deals = await this.prisma.deal.findMany({
      where: { organizationId, pipelineId },
      include: { customer: true, assignedUser: true },
    });

    return pipeline.stages.map((stage) => ({
      stage,
      deals: deals.filter((d) => d.stageId === stage.id),
    }));
  }

  async findOne(organizationId: string, id: string) {
    const deal = await this.prisma.deal.findFirst({
      where: { id, organizationId },
      include: { stage: true, pipeline: true, customer: true, lead: true, assignedUser: true, tasks: true },
    });
    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async update(organizationId: string, id: string, dto: UpdateDealDto) {
    await this.findOne(organizationId, id);
    return this.prisma.deal.update({ where: { id }, data: dto });
  }

  /** Moves a deal to a new stage within its own pipeline (Kanban drag & drop). */
  async moveStage(organizationId: string, id: string, stageId: string) {
    const deal = await this.findOne(organizationId, id);
    await this.assertStageBelongsToPipeline(deal.pipelineId, stageId, organizationId);

    const stage = await this.prisma.stage.findUnique({ where: { id: stageId } });

    const updated = await this.prisma.deal.update({
      where: { id },
      data: {
        stageId,
        status: stage?.isWon ? 'WON' : stage?.isLost ? 'LOST' : 'OPEN',
        closedAt: stage?.isWon || stage?.isLost ? new Date() : null,
      },
    });

    if (deal.assignedUserId && stage) {
      await this.notificationsService.create({
        organizationId,
        userId: deal.assignedUserId,
        type: NotificationType.DEAL_STAGE_CHANGED,
        title: `Deal moved to ${stage.name}`,
        body: deal.title,
      });
    }

    return updated;
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.deal.delete({ where: { id } });
    return { success: true };
  }

  private async assertStageBelongsToPipeline(pipelineId: string, stageId: string, organizationId: string) {
    const pipeline = await this.prisma.pipeline.findFirst({ where: { id: pipelineId, organizationId } });
    if (!pipeline) throw new NotFoundException('Pipeline not found');

    const stage = await this.prisma.stage.findFirst({ where: { id: stageId, pipelineId } });
    if (!stage) {
      throw new BadRequestException('That stage does not belong to the specified pipeline');
    }
  }
}
