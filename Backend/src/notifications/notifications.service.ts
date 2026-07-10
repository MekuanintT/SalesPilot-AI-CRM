import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationChannel, NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Called internally by other modules (Leads, Deals, Tasks) - not exposed via HTTP. */
  create(params: {
    organizationId: string;
    userId: string;
    type: NotificationType;
    title: string;
    body?: string;
    channel?: NotificationChannel;
  }) {
    return this.prisma.notification.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        channel: params.channel ?? NotificationChannel.IN_APP,
      },
    });
  }

  listForUser(organizationId: string, userId: string, unreadOnly?: boolean) {
    return this.prisma.notification.findMany({
      where: {
        organizationId,
        userId,
        ...(unreadOnly ? { read: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markRead(organizationId: string, userId: string, id: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, organizationId, userId },
    });
    if (!notification) throw new NotFoundException('Notification not found');

    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }

  async markAllRead(organizationId: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { organizationId, userId, read: false },
      data: { read: true },
    });
    return { success: true };
  }
}
