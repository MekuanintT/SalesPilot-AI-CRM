import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EmailStatus, Role } from '@prisma/client';
import { EmailsService } from './emails.service';
import { CreateEmailTemplateDto, UpdateEmailTemplateDto } from './dto/email-template.dto';
import { CreateCampaignDto, UpdateCampaignDto } from './dto/campaign.dto';
import { SendEmailDto } from './dto/send-email.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('emails')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id')
export class EmailsController {
  constructor(private readonly emailsService: EmailsService) {}

  // ---------------- Templates ----------------

  @Post('email-templates')
  @ApiOperation({ summary: 'Create an email template' })
  createTemplate(@Param('id') orgId: string, @Body() dto: CreateEmailTemplateDto) {
    return this.emailsService.createTemplate(orgId, dto);
  }

  @Get('email-templates')
  @ApiOperation({ summary: 'List email templates' })
  listTemplates(@Param('id') orgId: string) {
    return this.emailsService.listTemplates(orgId);
  }

  @Get('email-templates/:templateId')
  @ApiOperation({ summary: 'Get an email template' })
  getTemplate(@Param('id') orgId: string, @Param('templateId') templateId: string) {
    return this.emailsService.getTemplate(orgId, templateId);
  }

  @Patch('email-templates/:templateId')
  @ApiOperation({ summary: 'Update an email template' })
  updateTemplate(
    @Param('id') orgId: string,
    @Param('templateId') templateId: string,
    @Body() dto: UpdateEmailTemplateDto,
  ) {
    return this.emailsService.updateTemplate(orgId, templateId, dto);
  }

  @Delete('email-templates/:templateId')
  @ApiOperation({ summary: 'Delete an email template' })
  deleteTemplate(@Param('id') orgId: string, @Param('templateId') templateId: string) {
    return this.emailsService.deleteTemplate(orgId, templateId);
  }

  // ---------------- Campaigns ----------------

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Post('email-campaigns')
  @ApiOperation({ summary: 'Create an email campaign (OWNER/ADMIN/MANAGER only)' })
  createCampaign(@Param('id') orgId: string, @Body() dto: CreateCampaignDto) {
    return this.emailsService.createCampaign(orgId, dto);
  }

  @Get('email-campaigns')
  @ApiOperation({ summary: 'List email campaigns' })
  listCampaigns(@Param('id') orgId: string) {
    return this.emailsService.listCampaigns(orgId);
  }

  @Get('email-campaigns/:campaignId')
  @ApiOperation({ summary: 'Get a campaign with all its emails' })
  getCampaign(@Param('id') orgId: string, @Param('campaignId') campaignId: string) {
    return this.emailsService.getCampaign(orgId, campaignId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Patch('email-campaigns/:campaignId')
  @ApiOperation({ summary: 'Update a campaign (OWNER/ADMIN/MANAGER only)' })
  updateCampaign(
    @Param('id') orgId: string,
    @Param('campaignId') campaignId: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.emailsService.updateCampaign(orgId, campaignId, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.MANAGER)
  @Delete('email-campaigns/:campaignId')
  @ApiOperation({ summary: 'Delete a campaign (OWNER/ADMIN/MANAGER only)' })
  deleteCampaign(@Param('id') orgId: string, @Param('campaignId') campaignId: string) {
    return this.emailsService.deleteCampaign(orgId, campaignId);
  }

  // ---------------- Send / List ----------------

  @Post('emails/send')
  @ApiOperation({ summary: 'Send an email (from a template or raw subject/body), tracks open/click' })
  send(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: SendEmailDto) {
    return this.emailsService.send(orgId, user.id, dto);
  }

  @Get('emails')
  @ApiOperation({ summary: 'List sent emails (optional ?campaignId=&status=)' })
  listEmails(
    @Param('id') orgId: string,
    @Query('campaignId') campaignId?: string,
    @Query('status') status?: EmailStatus,
  ) {
    return this.emailsService.listEmails(orgId, { campaignId, status });
  }

  @Get('emails/:emailId')
  @ApiOperation({ summary: 'Get a sent email, including open/click timestamps' })
  getEmail(@Param('id') orgId: string, @Param('emailId') emailId: string) {
    return this.emailsService.getEmail(orgId, emailId);
  }
}
