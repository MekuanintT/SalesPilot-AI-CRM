import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { BootstrapAdminDto, UpdateOrgPlanDto } from './dto/admin.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlatformAdminGuard } from '../common/guards/platform-admin.guard';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('bootstrap')
  @ApiOperation({ summary: 'One-time: promote a user to platform admin using ADMIN_BOOTSTRAP_SECRET' })
  bootstrap(@Body() dto: BootstrapAdminDto) {
    return this.adminService.bootstrapAdmin(dto.email, dto.secret);
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Get('stats')
  @ApiOperation({ summary: 'Platform-wide overview stats (platform admin only)' })
  stats() {
    return this.adminService.platformStats();
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Get('users')
  @ApiOperation({ summary: 'List all users across the platform (platform admin only)' })
  listUsers(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.adminService.listUsers(page ? +page : undefined, pageSize ? +pageSize : undefined);
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Get('organizations')
  @ApiOperation({ summary: 'List all organizations across the platform (platform admin only)' })
  listOrganizations(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.adminService.listOrganizations(page ? +page : undefined, pageSize ? +pageSize : undefined);
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Patch('organizations/:orgId/plan')
  @ApiOperation({ summary: "Override an organization's subscription plan (platform admin only)" })
  updateOrgPlan(@Param('orgId') orgId: string, @Body() dto: UpdateOrgPlanDto) {
    return this.adminService.updateOrgPlan(orgId, dto);
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Get('payments')
  @ApiOperation({ summary: 'List all payments across the platform (platform admin only)' })
  listPayments(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.adminService.listPayments(page ? +page : undefined, pageSize ? +pageSize : undefined);
  }

  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @Get('audit-logs')
  @ApiOperation({ summary: 'List audit logs across the platform (platform admin only)' })
  listAuditLogs(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.adminService.listAuditLogs(page ? +page : undefined, pageSize ? +pageSize : undefined);
  }
}
