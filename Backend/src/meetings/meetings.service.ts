import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';

@Injectable()
export class MeetingsService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizationId: string, dto: CreateMeetingDto) {
    return this.prisma.meeting.create({
      data: {
        ...dto,
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
        organizationId,
      },
    });
  }

  findAll(organizationId: string, filters: { from?: string; to?: string } = {}) {
    return this.prisma.meeting.findMany({
      where: {
        organizationId,
        ...(filters.from ? { startTime: { gte: new Date(filters.from) } } : {}),
        ...(filters.to ? { endTime: { lte: new Date(filters.to) } } : {}),
      },
      include: { customer: true, deal: true },
      orderBy: { startTime: 'asc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const meeting = await this.prisma.meeting.findFirst({
      where: { id, organizationId },
      include: { customer: true, deal: true },
    });
    if (!meeting) throw new NotFoundException('Meeting not found');
    return meeting;
  }

  async update(organizationId: string, id: string, dto: UpdateMeetingDto) {
    await this.findOne(organizationId, id);
    return this.prisma.meeting.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.startTime ? { startTime: new Date(dto.startTime) } : {}),
        ...(dto.endTime ? { endTime: new Date(dto.endTime) } : {}),
      },
    });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.meeting.delete({ where: { id } });
    return { success: true };
  }
}
