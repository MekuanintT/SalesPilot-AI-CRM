import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { PipelinesService } from './pipelines.service';
import { CreatePipelineDto } from './dto/create-pipeline.dto';
import { CreateStageDto, UpdateStageDto } from './dto/stage.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('pipelines')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/pipelines')
export class PipelinesController {
  constructor(private readonly pipelinesService: PipelinesService) {}

  @Get()
  @ApiOperation({ summary: 'List pipelines with their stages' })
  findAll(@Param('id') orgId: string) {
    return this.pipelinesService.findAll(orgId);
  }

  @Get(':pipelineId')
  @ApiOperation({ summary: 'Get a pipeline with its stages' })
  findOne(@Param('id') orgId: string, @Param('pipelineId') pipelineId: string) {
    return this.pipelinesService.findOne(orgId, pipelineId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a new pipeline (OWNER/ADMIN only)' })
  create(@Param('id') orgId: string, @Body() dto: CreatePipelineDto) {
    return this.pipelinesService.create(orgId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':pipelineId')
  @ApiOperation({ summary: 'Delete a pipeline (OWNER/ADMIN only)' })
  remove(@Param('id') orgId: string, @Param('pipelineId') pipelineId: string) {
    return this.pipelinesService.remove(orgId, pipelineId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post(':pipelineId/stages')
  @ApiOperation({ summary: 'Add a stage to a pipeline (OWNER/ADMIN only)' })
  addStage(
    @Param('id') orgId: string,
    @Param('pipelineId') pipelineId: string,
    @Body() dto: CreateStageDto,
  ) {
    return this.pipelinesService.addStage(orgId, pipelineId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Patch(':pipelineId/stages/:stageId')
  @ApiOperation({ summary: 'Update a stage (rename/reorder/mark won-lost) (OWNER/ADMIN only)' })
  updateStage(
    @Param('id') orgId: string,
    @Param('pipelineId') pipelineId: string,
    @Param('stageId') stageId: string,
    @Body() dto: UpdateStageDto,
  ) {
    return this.pipelinesService.updateStage(orgId, pipelineId, stageId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':pipelineId/stages/:stageId')
  @ApiOperation({ summary: 'Delete a stage (OWNER/ADMIN only)' })
  removeStage(
    @Param('id') orgId: string,
    @Param('pipelineId') pipelineId: string,
    @Param('stageId') stageId: string,
  ) {
    return this.pipelinesService.removeStage(orgId, pipelineId, stageId);
  }
}
