import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateNoteDto } from './dto/create-note.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizationId: string, dto: CreateCustomerDto) {
    return this.prisma.customer.create({ data: { ...dto, organizationId } });
  }

  findAll(organizationId: string, search?: string) {
    return this.prisma.customer.findMany({
      where: {
        organizationId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { contact: true, company: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, organizationId },
      include: { contact: true, company: true },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async update(organizationId: string, id: string, dto: UpdateCustomerDto) {
    await this.findOne(organizationId, id);
    return this.prisma.customer.update({ where: { id }, data: dto });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.customer.delete({ where: { id } });
    return { success: true };
  }

  async addNote(organizationId: string, customerId: string, authorId: string, dto: CreateNoteDto) {
    await this.findOne(organizationId, customerId);
    return this.prisma.note.create({
      data: { organizationId, customerId, authorId, content: dto.content },
    });
  }

  /** Combined chronological feed of notes, activities, and meetings for a customer. */
  async getTimeline(organizationId: string, customerId: string) {
    await this.findOne(organizationId, customerId);

    const [notes, activities, meetings] = await Promise.all([
      this.prisma.note.findMany({ where: { customerId }, include: { author: true } }),
      this.prisma.activity.findMany({ where: { customerId }, include: { user: true } }),
      this.prisma.meeting.findMany({ where: { customerId } }),
    ]);

    const timeline = [
      ...notes.map((n) => ({
        type: 'note' as const,
        id: n.id,
        content: n.content,
        author: n.author ? `${n.author.firstName ?? ''} ${n.author.lastName ?? ''}`.trim() : null,
        createdAt: n.createdAt,
      })),
      ...activities.map((a) => ({
        type: 'activity' as const,
        id: a.id,
        activityType: a.type,
        content: a.content,
        author: a.user ? `${a.user.firstName ?? ''} ${a.user.lastName ?? ''}`.trim() : null,
        createdAt: a.createdAt,
      })),
      ...meetings.map((m) => ({
        type: 'meeting' as const,
        id: m.id,
        title: m.title,
        startTime: m.startTime,
        endTime: m.endTime,
        createdAt: m.createdAt,
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return timeline;
  }
}
