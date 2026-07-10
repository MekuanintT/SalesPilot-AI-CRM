import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

const INVITE_EXPIRY_DAYS = 7;

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  // ----------------------------------------------------------------
  // ORGANIZATIONS
  // ----------------------------------------------------------------
  async create(userId: string, dto: CreateOrganizationDto) {
    const slugBase = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = `${slugBase}-${randomBytes(3).toString('hex')}`;

    return this.prisma.organization.create({
      data: {
        name: dto.name,
        slug,
        members: {
          create: { userId, role: 'OWNER' },
        },
        pipelines: {
          create: {
            name: 'Default Pipeline',
            isDefault: true,
            stages: {
              create: [
                { name: 'New', order: 1 },
                { name: 'Contacted', order: 2 },
                { name: 'Qualified', order: 3 },
                { name: 'Proposal', order: 4 },
                { name: 'Negotiation', order: 5 },
                { name: 'Won', order: 6, isWon: true },
                { name: 'Lost', order: 7, isLost: true },
              ],
            },
          },
        },
      },
    });
  }

  async listForUser(userId: string) {
    const memberships = await this.prisma.member.findMany({
      where: { userId },
      include: { organization: true },
    });

    return memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      plan: m.organization.plan,
      role: m.role,
    }));
  }

  async findById(id: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(id: string, dto: UpdateOrganizationDto) {
    return this.prisma.organization.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.prisma.organization.delete({ where: { id } });
    return { success: true };
  }

  // ----------------------------------------------------------------
  // MEMBERS
  // ----------------------------------------------------------------
  async listMembers(organizationId: string) {
    const members = await this.prisma.member.findMany({
      where: { organizationId },
      include: { user: true },
      orderBy: { createdAt: 'asc' },
    });

    return members.map((m) => ({
      memberId: m.id,
      role: m.role,
      joinedAt: m.createdAt,
      user: {
        id: m.user.id,
        email: m.user.email,
        firstName: m.user.firstName,
        lastName: m.user.lastName,
        avatarUrl: m.user.avatarUrl,
      },
    }));
  }

  async updateMemberRole(organizationId: string, memberId: string, dto: UpdateMemberRoleDto) {
    const member = await this.getMemberOrThrow(organizationId, memberId);

    if (member.role === 'OWNER' && dto.role !== 'OWNER') {
      await this.assertNotLastOwner(organizationId);
    }

    return this.prisma.member.update({
      where: { id: memberId },
      data: { role: dto.role },
    });
  }

  async removeMember(organizationId: string, memberId: string) {
    const member = await this.getMemberOrThrow(organizationId, memberId);

    if (member.role === 'OWNER') {
      await this.assertNotLastOwner(organizationId);
    }

    await this.prisma.member.delete({ where: { id: memberId } });
    return { success: true };
  }

  private async getMemberOrThrow(organizationId: string, memberId: string) {
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!member) throw new NotFoundException('Member not found in this organization');
    return member;
  }

  /** Throws if the organization would be left with zero OWNERs. */
  private async assertNotLastOwner(organizationId: string) {
    const ownerCount = await this.prisma.member.count({
      where: { organizationId, role: 'OWNER' },
    });
    if (ownerCount <= 1) {
      throw new BadRequestException(
        'This organization must have at least one OWNER. Promote another member first.',
      );
    }
  }

  // ----------------------------------------------------------------
  // INVITES
  // ----------------------------------------------------------------
  async createInvite(organizationId: string, dto: InviteMemberDto) {
    const org = await this.findById(organizationId);

    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingUser) {
      const alreadyMember = await this.prisma.member.findUnique({
        where: { userId_organizationId: { userId: existingUser.id, organizationId } },
      });
      if (alreadyMember) {
        throw new ConflictException('This person is already a member of the organization');
      }
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + INVITE_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const invite = await this.prisma.organizationInvite.create({
      data: {
        organizationId,
        email: dto.email,
        role: dto.role ?? Role.SALES,
        token,
        expiresAt,
      },
    });

    const link = `${this.config.get<string>('frontendUrl')}/accept-invite?token=${token}`;
    await this.mailService.sendInviteEmail(dto.email, org.name, link);

    return invite;
  }

  async listInvites(organizationId: string) {
    return this.prisma.organizationInvite.findMany({
      where: { organizationId, acceptedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeInvite(organizationId: string, inviteId: string) {
    const invite = await this.prisma.organizationInvite.findFirst({
      where: { id: inviteId, organizationId },
    });
    if (!invite) throw new NotFoundException('Invite not found');

    await this.prisma.organizationInvite.delete({ where: { id: inviteId } });
    return { success: true };
  }

  async acceptInvite(userId: string, userEmail: string, token: string) {
    const invite = await this.prisma.organizationInvite.findUnique({ where: { token } });

    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      throw new BadRequestException('This invite is invalid or has expired');
    }

    if (invite.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenException('This invite was sent to a different email address');
    }

    const existingMember = await this.prisma.member.findUnique({
      where: { userId_organizationId: { userId, organizationId: invite.organizationId } },
    });
    if (existingMember) {
      throw new ConflictException('You are already a member of this organization');
    }

    const [member] = await this.prisma.$transaction([
      this.prisma.member.create({
        data: { userId, organizationId: invite.organizationId, role: invite.role },
      }),
      this.prisma.organizationInvite.update({
        where: { id: invite.id },
        data: { acceptedAt: new Date() },
      }),
    ]);

    return this.findById(member.organizationId);
  }
}
