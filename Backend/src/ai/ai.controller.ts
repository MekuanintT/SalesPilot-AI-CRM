import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { EmailWriterDto } from './dto/email-writer.dto';
import { ProposalGeneratorDto } from './dto/proposal-generator.dto';
import { SalesCoachDto } from './dto/sales-coach.dto';
import { MeetingSummaryDto } from './dto/meeting-summary.dto';
import { AiChatDto } from './dto/ai-chat.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('email-writer')
  @ApiOperation({ summary: 'AI Email Writer - generate a professional email from a prompt' })
  writeEmail(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: EmailWriterDto) {
    return this.aiService.writeEmail(orgId, user.id, dto);
  }

  @Post('proposal-generator')
  @ApiOperation({ summary: 'AI Proposal Generator - scope, pricing, timeline from a deal' })
  generateProposal(
    @Param('id') orgId: string,
    @CurrentUser() user: any,
    @Body() dto: ProposalGeneratorDto,
  ) {
    return this.aiService.generateProposal(orgId, user.id, dto);
  }

  @Post('sales-coach')
  @ApiOperation({ summary: 'AI Sales Coach - recommendations based on deal history' })
  salesCoach(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: SalesCoachDto) {
    return this.aiService.salesCoach(orgId, user.id, dto);
  }

  @Post('meeting-summary')
  @ApiOperation({ summary: 'AI Meeting Summary - summary, action items, risks, next steps from a transcript' })
  summarizeMeeting(
    @Param('id') orgId: string,
    @CurrentUser() user: any,
    @Body() dto: MeetingSummaryDto,
  ) {
    return this.aiService.summarizeMeeting(orgId, user.id, dto);
  }

  @Post('chat')
  @ApiOperation({ summary: 'AI Customer Chat - ask questions about your CRM data' })
  chat(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: AiChatDto) {
    return this.aiService.chat(orgId, user.id, dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List past AI conversations for the current user' })
  listConversations(@Param('id') orgId: string, @CurrentUser() user: any) {
    return this.aiService.listConversations(orgId, user.id);
  }

  @Get('conversations/:conversationId')
  @ApiOperation({ summary: 'Get a full AI conversation with all messages' })
  getConversation(
    @Param('id') orgId: string,
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: any,
  ) {
    return this.aiService.getConversation(orgId, user.id, conversationId);
  }
}
