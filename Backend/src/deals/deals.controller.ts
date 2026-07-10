import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { DealsService } from './deals.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { MoveDealDto } from './dto/move-deal.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('deals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a deal' })
  create(@Param('id') orgId: string, @Body() dto: CreateDealDto) {
    return this.dealsService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List deals (optional ?pipelineId=&assignedUserId=)' })
  findAll(
    @Param('id') orgId: string,
    @Query('pipelineId') pipelineId?: string,
    @Query('assignedUserId') assignedUserId?: string,
  ) {
    return this.dealsService.findAll(orgId, { pipelineId, assignedUserId });
  }

  @Get('board')
  @ApiOperation({ summary: 'Deals grouped by stage for a pipeline, ready for a Kanban board (?pipelineId=required)' })
  board(@Param('id') orgId: string, @Query('pipelineId') pipelineId: string) {
    return this.dealsService.board(orgId, pipelineId);
  }

  @Get(':dealId')
  @ApiOperation({ summary: 'Get a deal' })
  findOne(@Param('id') orgId: string, @Param('dealId') dealId: string) {
    return this.dealsService.findOne(orgId, dealId);
  }

  @Patch(':dealId')
  @ApiOperation({ summary: 'Update a deal (title, value, assignee, etc.)' })
  update(@Param('id') orgId: string, @Param('dealId') dealId: string, @Body() dto: UpdateDealDto) {
    return this.dealsService.update(orgId, dealId, dto);
  }

  @Patch(':dealId/move')
  @ApiOperation({ summary: 'Move a deal to a different stage (Kanban drag & drop)' })
  move(@Param('id') orgId: string, @Param('dealId') dealId: string, @Body() dto: MoveDealDto) {
    return this.dealsService.moveStage(orgId, dealId, dto.stageId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':dealId')
  @ApiOperation({ summary: 'Delete a deal (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('dealId') dealId: string) {
    return this.dealsService.remove(orgId, dealId);
  }
}
