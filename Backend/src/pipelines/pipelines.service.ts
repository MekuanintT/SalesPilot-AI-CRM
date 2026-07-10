import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePipelineDto } from './dto/create-pipeline.dto';
import { CreateStageDto, UpdateStageDto } from './dto/stage.dto';

@Injectable()
export class PipelinesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(organizationId: string) {
    return this.prisma.pipeline.findMany({
      where: { organizationId },
      include: { stages: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const pipeline = await this.prisma.pipeline.findFirst({
      where: { id, organizationId },
      include: { stages: { orderBy: { order: 'asc' } } },
    });
    if (!pipeline) throw new NotFoundException('Pipeline not found');
    return pipeline;
  }

  create(organizationId: string, dto: CreatePipelineDto) {
    return this.prisma.pipeline.create({
      data: {
        organizationId,
        name: dto.name,
        stages: {
          create: [
            { name: 'New', order: 1 },
            { name: 'Won', order: 2, isWon: true },
            { name: 'Lost', order: 3, isLost: true },
          ],
        },
      },
      include: { stages: true },
    });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.pipeline.delete({ where: { id } });
    return { success: true };
  }

  // ---------------- Stages ----------------

  async addStage(organizationId: string, pipelineId: string, dto: CreateStageDto) {
    await this.findOne(organizationId, pipelineId);
    return this.prisma.stage.create({ data: { ...dto, pipelineId } });
  }

  async updateStage(organizationId: string, pipelineId: string, stageId: string, dto: UpdateStageDto) {
    await this.getStageOrThrow(organizationId, pipelineId, stageId);
    return this.prisma.stage.update({ where: { id: stageId }, data: dto });
  }

  async removeStage(organizationId: string, pipelineId: string, stageId: string) {
    await this.getStageOrThrow(organizationId, pipelineId, stageId);
    await this.prisma.stage.delete({ where: { id: stageId } });
    return { success: true };
  }

  private async getStageOrThrow(organizationId: string, pipelineId: string, stageId: string) {
    await this.findOne(organizationId, pipelineId);
    const stage = await this.prisma.stage.findFirst({ where: { id: stageId, pipelineId } });
    if (!stage) throw new NotFoundException('Stage not found in this pipeline');
    return stage;
  }
}
