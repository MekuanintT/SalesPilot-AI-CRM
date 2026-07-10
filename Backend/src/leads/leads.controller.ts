import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LeadStage, Role } from '@prisma/client';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateLeadStageDto } from './dto/update-lead-stage.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a lead' })
  create(@Param('id') orgId: string, @Body() dto: CreateLeadDto) {
    return this.leadsService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List leads (optional ?stage=&assignedUserId=)' })
  findAll(
    @Param('id') orgId: string,
    @Query('stage') stage?: LeadStage,
    @Query('assignedUserId') assignedUserId?: string,
  ) {
    return this.leadsService.findAll(orgId, { stage, assignedUserId });
  }

  @Get('board')
  @ApiOperation({ summary: 'Leads grouped by stage, ready for a Kanban board' })
  board(@Param('id') orgId: string) {
    return this.leadsService.board(orgId);
  }

  @Get(':leadId')
  @ApiOperation({ summary: 'Get a lead' })
  findOne(@Param('id') orgId: string, @Param('leadId') leadId: string) {
    return this.leadsService.findOne(orgId, leadId);
  }

  @Patch(':leadId')
  @ApiOperation({ summary: 'Update a lead' })
  update(@Param('id') orgId: string, @Param('leadId') leadId: string, @Body() dto: UpdateLeadDto) {
    return this.leadsService.update(orgId, leadId, dto);
  }

  @Patch(':leadId/stage')
  @ApiOperation({ summary: 'Move a lead to a different stage (Kanban drag & drop)' })
  updateStage(
    @Param('id') orgId: string,
    @Param('leadId') leadId: string,
    @Body() dto: UpdateLeadStageDto,
  ) {
    return this.leadsService.updateStage(orgId, leadId, dto.stage);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':leadId')
  @ApiOperation({ summary: 'Delete a lead (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('leadId') leadId: string) {
    return this.leadsService.remove(orgId, leadId);
  }
}
