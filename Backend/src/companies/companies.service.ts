import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizationId: string, dto: CreateCompanyDto) {
    return this.prisma.company.create({ data: { ...dto, organizationId } });
  }

  findAll(organizationId: string, search?: string) {
    return this.prisma.company.findMany({
      where: {
        organizationId,
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const company = await this.prisma.company.findFirst({ where: { id, organizationId } });
    if (!company) throw new NotFoundException('Company not found');
    return company;
  }

  async update(organizationId: string, id: string, dto: UpdateCompanyDto) {
    await this.findOne(organizationId, id);
    return this.prisma.company.update({ where: { id }, data: dto });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    await this.prisma.company.delete({ where: { id } });
    return { success: true };
  }
}
