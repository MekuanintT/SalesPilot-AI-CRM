import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('revenue')
  @ApiOperation({ summary: 'Monthly revenue from won deals (optional ?months=6)' })
  revenue(@Param('id') orgId: string, @Query('months') months?: string) {
    return this.reportsService.revenue(orgId, months ? parseInt(months, 10) : undefined);
  }

  @Get('conversion')
  @ApiOperation({ summary: 'Lead funnel: counts per stage and overall conversion rate' })
  conversion(@Param('id') orgId: string) {
    return this.reportsService.conversion(orgId);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Per-rep performance: deals won, revenue, tasks completed' })
  performance(@Param('id') orgId: string) {
    return this.reportsService.performance(orgId);
  }

  @Get('team-ranking')
  @ApiOperation({ summary: 'Team performance ranked by revenue won' })
  teamRanking(@Param('id') orgId: string) {
    return this.reportsService.teamRanking(orgId);
  }

  @Get('export')
  @ApiOperation({ summary: 'Download a CSV export (?type=deals|leads|customers)' })
  async export(
    @Param('id') orgId: string,
    @Query('type') type: 'deals' | 'leads' | 'customers' = 'deals',
    @Res() res: Response,
  ) {
    const { filename, csv } = await this.reportsService.exportCsv(orgId, type);
    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}
