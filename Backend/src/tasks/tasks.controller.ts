import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TaskStatus, Role } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a task (notifies the assignee, if set)' })
  create(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(orgId, user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List tasks (optional ?status=&assignedUserId=&dealId=)' })
  findAll(
    @Param('id') orgId: string,
    @Query('status') status?: TaskStatus,
    @Query('assignedUserId') assignedUserId?: string,
    @Query('dealId') dealId?: string,
  ) {
    return this.tasksService.findAll(orgId, { status, assignedUserId, dealId });
  }

  @Get(':taskId')
  @ApiOperation({ summary: 'Get a task' })
  findOne(@Param('id') orgId: string, @Param('taskId') taskId: string) {
    return this.tasksService.findOne(orgId, taskId);
  }

  @Patch(':taskId')
  @ApiOperation({ summary: 'Update a task' })
  update(@Param('id') orgId: string, @Param('taskId') taskId: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(orgId, taskId, dto);
  }

  @Patch(':taskId/status')
  @ApiOperation({ summary: 'Update just the status (e.g. mark done)' })
  updateStatus(
    @Param('id') orgId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateStatus(orgId, taskId, dto.status);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete(':taskId')
  @ApiOperation({ summary: 'Delete a task (OWNER/ADMIN/MANAGER only)' })
  remove(@Param('id') orgId: string, @Param('taskId') taskId: string) {
    return this.tasksService.remove(orgId, taskId);
  }
}
