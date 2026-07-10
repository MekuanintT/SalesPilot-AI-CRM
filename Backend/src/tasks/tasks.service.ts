import { Injectable, NotFoundException } from '@nestjs/common';
import { TaskStatus } from '@prisma/client';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(organizationId: string, createdById: string, dto: CreateTaskDto) {
    const task = await this.prisma.task.create({
      data: { ...dto, organizationId, createdById },
    });

    if (task.assignedUserId && task.assignedUserId !== createdById) {
      await this.notificationsService.create({
        organizationId,
        userId: task.assignedUserId,
        type: NotificationType.SYSTEM,
        title: 'New task assigned to you',
        body: task.title,
      });
    }

    return task;
  }

  findAll(
    organizationId: string,
    filters: { status?: TaskStatus; assignedUserId?: string; dealId?: string } = {},
  ) {
    return this.prisma.task.findMany({
      where: {
        organizationId,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.assignedUserId ? { assignedUserId: filters.assignedUserId } : {}),
        ...(filters.dealId ? { dealId: filters.dealId } : {}),
      },
      include: { assignedUser: true, deal: true },
      orderBy: { dueDate: 'asc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, organizationId },
      include: { assignedUser: true, deal: true },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(organizationId: string, id: string, dto: UpdateTaskDto) {
    const existing = await this.findOne(organizationId, id);
    const updated = await this.prisma.task.update({ where: { id }, data: dto });

    if (dto.assignedUserId && dto.assignedUserId !== existing.assignedUserId) {
      await this.notificationsService.create({
        organizationId,
        userId: dto.assignedUserId,
        type: NotificationType.SYSTEM,
        title: 'Task assigned to you',
        body: updated.title,
      });
    }

    return updated;
  }

  async updateStatus(organizationId: string, id: string, status: TaskStatus) {
    await this.findOne(organizationId, id);
    return this.prisma.task.update({ where: { id }, data: { status } });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.task.delete({ where: { id } });
    return { success: true };
  }
}
