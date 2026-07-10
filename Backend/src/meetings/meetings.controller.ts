import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';

@ApiTags('meetings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Post()
  @ApiOperation({ summary: 'Schedule a meeting' })
  create(@Param('id') orgId: string, @Body() dto: CreateMeetingDto) {
    return this.meetingsService.create(orgId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List meetings, e.g. for a calendar view (optional ?from=&to= ISO dates)' })
  findAll(@Param('id') orgId: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.meetingsService.findAll(orgId, { from, to });
  }

  @Get(':meetingId')
  @ApiOperation({ summary: 'Get a meeting' })
  findOne(@Param('id') orgId: string, @Param('meetingId') meetingId: string) {
    return this.meetingsService.findOne(orgId, meetingId);
  }

  @Patch(':meetingId')
  @ApiOperation({ summary: 'Update a meeting' })
  update(
    @Param('id') orgId: string,
    @Param('meetingId') meetingId: string,
    @Body() dto: UpdateMeetingDto,
  ) {
    return this.meetingsService.update(orgId, meetingId, dto);
  }

  @Delete(':meetingId')
  @ApiOperation({ summary: 'Cancel/delete a meeting' })
  remove(@Param('id') orgId: string, @Param('meetingId') meetingId: string) {
    return this.meetingsService.remove(orgId, meetingId);
  }
}
