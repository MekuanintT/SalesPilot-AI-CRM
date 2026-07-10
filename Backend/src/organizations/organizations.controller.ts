import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new organization (caller becomes OWNER)' })
  create(@CurrentUser() user: any, @Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List organizations the current user belongs to' })
  listForUser(@CurrentUser() user: any) {
    return this.organizationsService.listForUser(user.id);
  }

  @UseGuards(OrgMemberGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get an organization (must be a member)' })
  findOne(@Param('id') id: string) {
    return this.organizationsService.findById(id);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update organization details (OWNER/ADMIN only)' })
  update(@Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.organizationsService.update(id, dto);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an organization and all its data (OWNER only)' })
  remove(@Param('id') id: string) {
    return this.organizationsService.remove(id);
  }

  // ---------------- Members ----------------

  @UseGuards(OrgMemberGuard)
  @Get(':id/members')
  @ApiOperation({ summary: 'List members of the organization' })
  listMembers(@Param('id') id: string) {
    return this.organizationsService.listMembers(id);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Patch(':id/members/:memberId')
  @ApiOperation({ summary: "Change a member's role (OWNER/ADMIN only)" })
  updateMemberRole(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(id, memberId, dto);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Remove a member from the organization (OWNER/ADMIN only)' })
  removeMember(@Param('id') id: string, @Param('memberId') memberId: string) {
    return this.organizationsService.removeMember(id, memberId);
  }

  // ---------------- Invites ----------------

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post(':id/invites')
  @ApiOperation({ summary: 'Invite a new member by email (OWNER/ADMIN only)' })
  createInvite(@Param('id') id: string, @Body() dto: InviteMemberDto) {
    return this.organizationsService.createInvite(id, dto);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Get(':id/invites')
  @ApiOperation({ summary: 'List pending invites (OWNER/ADMIN only)' })
  listInvites(@Param('id') id: string) {
    return this.organizationsService.listInvites(id);
  }

  @UseGuards(OrgMemberGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':id/invites/:inviteId')
  @ApiOperation({ summary: 'Revoke a pending invite (OWNER/ADMIN only)' })
  revokeInvite(@Param('id') id: string, @Param('inviteId') inviteId: string) {
    return this.organizationsService.revokeInvite(id, inviteId);
  }
}

@ApiTags('invites')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('invites')
export class InvitesController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post('accept')
  @ApiOperation({ summary: 'Accept an organization invite using the token from the invite email' })
  accept(@CurrentUser() user: any, @Body() dto: AcceptInviteDto) {
    return this.organizationsService.acceptInvite(user.id, user.email, dto.token);
  }
}