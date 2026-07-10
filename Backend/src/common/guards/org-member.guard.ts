import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Verifies the authenticated user (req.user, set by JwtAuthGuard) is a member
 * of the organization identified by the :id route param, and attaches the
 * Member row to req.member so RolesGuard and handlers can use it.
 *
 * Must run AFTER JwtAuthGuard.
 */
@Injectable()
export class OrgMemberGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const organizationId = request.params.id ?? request.params.organizationId;
    const userId = request.user?.id;

    if (!organizationId || !userId) {
      throw new ForbiddenException('Organization membership could not be verified');
    }

    const member = await this.prisma.member.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
    });

    if (!member) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    request.member = member;
    return true;
  }
}
