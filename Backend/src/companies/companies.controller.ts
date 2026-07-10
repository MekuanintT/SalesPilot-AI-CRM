import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('companies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a company' })
  create(@Param('id') orgId: string, @Body() dto: CreateCompanyDto) {
    return this.companiesService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List companies (optional ?search=name)' })
  findAll(@Param('id') orgId: string, @Query('search') search?: string) {
    return this.companiesService.findAll(orgId, search);
  }

  @Get(':companyId')
  @ApiOperation({ summary: 'Get a company' })
  findOne(@Param('id') orgId: string, @Param('companyId') companyId: string) {
    return this.companiesService.findOne(orgId, companyId);
  }

  @Patch(':companyId')
  @ApiOperation({ summary: 'Update a company' })
  update(
    @Param('id') orgId: string,
    @Param('companyId') companyId: string,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companiesService.update(orgId, companyId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':companyId')
  @ApiOperation({ summary: 'Delete a company (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('companyId') companyId: string) {
    return this.companiesService.remove(orgId, companyId);
  }
}
