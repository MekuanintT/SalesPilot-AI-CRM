import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import * as qrcode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import {
  Jwt2faPayload,
  JwtAccessPayload,
  JwtResetPayload,
  JwtVerificationPayload,
} from './types/jwt-payload.type';

const SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ----------------------------------------------------------------
  // REGISTER
  // ----------------------------------------------------------------
  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const { user, organization } = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
        },
      });

      const slugBase = dto.organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const slug = `${slugBase}-${newUser.id.slice(-6)}`;

      const newOrg = await tx.organization.create({
        data: {
          name: dto.organizationName,
          slug,
          members: {
            create: {
              userId: newUser.id,
              role: 'OWNER',
            },
          },
        },
      });

      return { user: newUser, organization: newOrg };
    });

    await this.sendVerificationEmail(user.id, user.email);

    const tokens = await this.issueTokens(user.id, user.email);
    return {
      user: this.usersService.toPublic(user),
      organization: { id: organization.id, name: organization.name, slug: organization.slug },
      ...tokens,
    };
  }

  // ----------------------------------------------------------------
  // LOGIN (email + password)
  // ----------------------------------------------------------------
  async validateUserCredentials(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.passwordHash) return null;

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) return null;

    return user;
  }

  async login(
    user: { id: string; email: string; twoFactorEnabled: boolean },
  ): Promise<
    | { requiresTwoFactor: true; tempToken: string }
    | { requiresTwoFactor: false; accessToken: string; refreshToken: string }
  > {
    if (user.twoFactorEnabled) {
      const tempToken = await this.jwtService.signAsync(
        { sub: user.id, purpose: '2fa' } satisfies Jwt2faPayload,
        {
          secret: this.config.get<string>('jwt.twoFactorSecret'),
          expiresIn: '5m',
        },
      );
      return { requiresTwoFactor: true, tempToken };
    }

    const tokens = await this.issueTokens(user.id, user.email);
    return { requiresTwoFactor: false, ...tokens };
  }

  // ----------------------------------------------------------------
  // TOKEN ISSUANCE / REFRESH / LOGOUT
  // ----------------------------------------------------------------
  private async issueTokens(userId: string, email: string) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, email } satisfies JwtAccessPayload,
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: this.config.get<string>('jwt.accessExpiresIn'),
      },
    );

    const expiresAt = this.parseExpiryToDate(
      this.config.get<string>('jwt.refreshExpiresIn') ?? '7d',
    );

    // Create the DB row first (without the token string) to get an id,
    // then sign a refresh JWT that embeds that id for lookup on refresh.
    const tokenRow = await this.prisma.refreshToken.create({
      data: {
        token: '', // placeholder, filled in right after signing
        userId,
        expiresAt,
      },
    });

    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, tokenId: tokenRow.id },
      {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: this.config.get<string>('jwt.refreshExpiresIn'),
      },
    );

    await this.prisma.refreshToken.update({
      where: { id: tokenRow.id },
      data: { token: refreshToken },
    });

    return { accessToken, refreshToken };
  }

  async refresh(user: { id: string; email: string }, tokenId: string) {
    // Rotate: revoke the old refresh token, issue a new pair.
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revoked: true },
    });
    return this.issueTokens(user.id, user.email);
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
    return { success: true };
  }

  private parseExpiryToDate(expiresIn: string): Date {
    const match = /^(\d+)([smhd])$/.exec(expiresIn);
    const now = new Date();
    if (!match) return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // default 7d

    const value = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return new Date(now.getTime() + value * multipliers[unit]);
  }

  // ----------------------------------------------------------------
  // EMAIL VERIFICATION
  // ----------------------------------------------------------------
  async sendVerificationEmail(userId: string, email: string) {
    const token = await this.jwtService.signAsync(
      { sub: userId, purpose: 'email-verify' } satisfies JwtVerificationPayload,
      {
        secret: this.config.get<string>('jwt.verificationSecret'),
        expiresIn: '24h',
      },
    );
    const link = `${this.config.get<string>('frontendUrl')}/verify-email?token=${token}`;
    await this.mailService.sendVerificationEmail(email, link);
  }

  async verifyEmail(token: string) {
    let payload: JwtVerificationPayload;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.config.get<string>('jwt.verificationSecret'),
      });
    } catch {
      throw new BadRequestException('Verification link is invalid or has expired');
    }

    if (payload.purpose !== 'email-verify') {
      throw new BadRequestException('Invalid token');
    }

    await this.usersService.update(payload.sub, { emailVerifiedAt: new Date() });
    return { success: true };
  }

  // ----------------------------------------------------------------
  // PASSWORD RESET
  // ----------------------------------------------------------------
  async requestPasswordReset(email: string) {
    const user = await this.usersService.findByEmail(email);
    // Always return success even if not found, to avoid leaking which emails are registered.
    if (!user) return { success: true };

    const token = await this.jwtService.signAsync(
      { sub: user.id, purpose: 'password-reset' } satisfies JwtResetPayload,
      {
        secret: this.config.get<string>('jwt.resetSecret'),
        expiresIn: '1h',
      },
    );
    const link = `${this.config.get<string>('frontendUrl')}/reset-password?token=${token}`;
    await this.mailService.sendPasswordResetEmail(email, link);
    return { success: true };
  }

  async resetPassword(token: string, newPassword: string) {
    let payload: JwtResetPayload;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.config.get<string>('jwt.resetSecret'),
      });
    } catch {
      throw new BadRequestException('Reset link is invalid or has expired');
    }

    if (payload.purpose !== 'password-reset') {
      throw new BadRequestException('Invalid token');
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.usersService.update(payload.sub, { passwordHash });

    // Invalidate all existing sessions after a password reset.
    await this.prisma.refreshToken.updateMany({
      where: { userId: payload.sub, revoked: false },
      data: { revoked: true },
    });

    return { success: true };
  }

  // ----------------------------------------------------------------
  // TWO-FACTOR AUTHENTICATION (TOTP)
  // ----------------------------------------------------------------
  async generate2faSecret(userId: string, email: string) {
    const secret = authenticator.generateSecret();
    await this.usersService.update(userId, { twoFactorSecret: secret });

    const otpAuthUrl = authenticator.keyuri(email, 'SalesPilot CRM', secret);
    const qrCodeDataUrl = await qrcode.toDataURL(otpAuthUrl);

    return { secret, qrCodeDataUrl };
  }

  async enable2fa(userId: string, code: string) {
    const user = await this.usersService.findById(userId);
    if (!user?.twoFactorSecret) {
      throw new BadRequestException('Call /auth/2fa/generate first');
    }

    const valid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
    if (!valid) {
      throw new BadRequestException('Invalid authentication code');
    }

    await this.usersService.update(userId, { twoFactorEnabled: true });
    return { success: true };
  }

  async disable2fa(userId: string, code: string) {
    const user = await this.usersService.findById(userId);
    if (!user?.twoFactorSecret) {
      throw new BadRequestException('2FA is not enabled');
    }

    const valid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
    if (!valid) {
      throw new BadRequestException('Invalid authentication code');
    }

    await this.usersService.update(userId, { twoFactorEnabled: false, twoFactorSecret: null });
    return { success: true };
  }

  async verify2faLogin(tempToken: string, code: string) {
    let payload: Jwt2faPayload;
    try {
      payload = await this.jwtService.verifyAsync(tempToken, {
        secret: this.config.get<string>('jwt.twoFactorSecret'),
      });
    } catch {
      throw new UnauthorizedException('2FA session expired, please log in again');
    }

    if (payload.purpose !== '2fa') {
      throw new UnauthorizedException('Invalid token');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user?.twoFactorSecret) {
      throw new UnauthorizedException('2FA is not set up for this account');
    }

    const valid = authenticator.verify({ token: code, secret: user.twoFactorSecret });
    if (!valid) {
      throw new UnauthorizedException('Invalid authentication code');
    }

    return this.issueTokens(user.id, user.email);
  }

  // ----------------------------------------------------------------
  // OAUTH (Google / GitHub)
  // ----------------------------------------------------------------
  async findOrCreateOAuthUser(profile: {
    provider: 'google' | 'github';
    providerId: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
  }) {
    if (!profile.email) {
      throw new BadRequestException(
        `Could not read an email address from your ${profile.provider} account`,
      );
    }

    const existing =
      profile.provider === 'google'
        ? await this.usersService.findByGoogleId(profile.providerId)
        : await this.usersService.findByGithubId(profile.providerId);

    if (existing) return existing;

    // Link to an existing account with the same email, or create a new one.
    const byEmail = await this.usersService.findByEmail(profile.email);
    if (byEmail) {
      return this.usersService.update(byEmail.id, {
        ...(profile.provider === 'google' ? { googleId: profile.providerId } : {}),
        ...(profile.provider === 'github' ? { githubId: profile.providerId } : {}),
        avatarUrl: byEmail.avatarUrl ?? profile.avatarUrl,
      });
    }

    const created = await this.usersService.create({
      email: profile.email,
      firstName: profile.firstName ?? 'New',
      lastName: profile.lastName,
      avatarUrl: profile.avatarUrl,
      emailVerifiedAt: new Date(), // OAuth providers already verify email ownership
      ...(profile.provider === 'google' ? { googleId: profile.providerId } : {}),
      ...(profile.provider === 'github' ? { githubId: profile.providerId } : {}),
    });

    // New OAuth signups don't have an organization yet — the frontend
    // should route them to an "create your organization" step.
    return created;
  }
}