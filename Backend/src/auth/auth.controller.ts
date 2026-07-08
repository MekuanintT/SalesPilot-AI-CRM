import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RequestPasswordResetDto, ResetPasswordDto } from './dto/reset-password.dto';
import { Enable2faDto, Verify2faLoginDto } from './dto/two-factor.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { GoogleAuthGuard, GithubAuthGuard } from './guards/oauth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  // ---------------- Register / Login ----------------

  @Post('register')
  @ApiOperation({ summary: 'Create a new user + organization, sends verification email' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @ApiOperation({ summary: 'Login with email + password. May return requiresTwoFactor instead of tokens.' })
  login(@Body() _dto: LoginDto, @CurrentUser() user: any) {
    return this.authService.login(user);
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @ApiOperation({ summary: 'Exchange a refresh token for a new access + refresh token pair' })
  refresh(@Body() _dto: RefreshTokenDto, @Req() req: any) {
    return this.authService.refresh(req.user.user, req.user.tokenId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'Revoke all refresh tokens for the current user' })
  logout(@CurrentUser() user: any) {
    return this.authService.logout(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get the currently authenticated user' })
  me(@CurrentUser() user: any) {
    return this.usersService.toPublic(user);
  }

  // ---------------- Email verification ----------------

  @Post('verify-email')
  @ApiOperation({ summary: 'Verify email using the token from the verification email' })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('resend-verification')
  @ApiOperation({ summary: 'Resend the verification email' })
  resendVerification(@CurrentUser() user: any) {
    return this.authService.sendVerificationEmail(user.id, user.email);
  }

  // ---------------- Password reset ----------------

  @Post('forgot-password')
  @ApiOperation({ summary: 'Request a password reset email' })
  forgotPassword(@Body() dto: RequestPasswordResetDto) {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Set a new password using the token from the reset email' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  // ---------------- Two-factor authentication ----------------

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('2fa/generate')
  @ApiOperation({ summary: 'Generate a 2FA secret + QR code to scan in an authenticator app' })
  generate2fa(@CurrentUser() user: any) {
    return this.authService.generate2faSecret(user.id, user.email);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('2fa/enable')
  @ApiOperation({ summary: 'Confirm the 6-digit code to turn 2FA on' })
  enable2fa(@CurrentUser() user: any, @Body() dto: Enable2faDto) {
    return this.authService.enable2fa(user.id, dto.code);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('2fa/disable')
  @ApiOperation({ summary: 'Turn 2FA off (requires a valid current code)' })
  disable2fa(@CurrentUser() user: any, @Body() dto: Enable2faDto) {
    return this.authService.disable2fa(user.id, dto.code);
  }

  @Post('2fa/verify')
  @ApiOperation({ summary: 'Complete login by submitting the 2FA code + tempToken from /auth/login' })
  verify2fa(@Body() dto: Verify2faLoginDto) {
    return this.authService.verify2faLogin(dto.tempToken, dto.code);
  }

  // ---------------- OAuth: Google ----------------

  @UseGuards(GoogleAuthGuard)
  @Get('google')
  @ApiOperation({ summary: 'Redirects to Google for OAuth consent' })
  googleAuth() {
    // Passport handles the redirect; nothing to do here.
  }

  @UseGuards(GoogleAuthGuard)
  @Get('google/callback')
  @ApiOperation({ summary: 'Google OAuth callback - redirects to frontend with tokens' })
  async googleCallback(@Req() req: any, @Res() res: Response) {
    const user = await this.authService.findOrCreateOAuthUser({
      provider: 'google',
      providerId: req.user.googleId,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      avatarUrl: req.user.avatarUrl,
    });
    await this.redirectWithTokens(user, res);
  }

  // ---------------- OAuth: GitHub ----------------

  @UseGuards(GithubAuthGuard)
  @Get('github')
  @ApiOperation({ summary: 'Redirects to GitHub for OAuth consent' })
  githubAuth() {
    // Passport handles the redirect; nothing to do here.
  }

  @UseGuards(GithubAuthGuard)
  @Get('github/callback')
  @ApiOperation({ summary: 'GitHub OAuth callback - redirects to frontend with tokens' })
  async githubCallback(@Req() req: any, @Res() res: Response) {
    const user = await this.authService.findOrCreateOAuthUser({
      provider: 'github',
      providerId: req.user.githubId,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      avatarUrl: req.user.avatarUrl,
    });
    await this.redirectWithTokens(user, res);
  }

  private async redirectWithTokens(user: { id: string; email: string; twoFactorEnabled: boolean }, res: Response) {
    const result = await this.authService.login(user);
    const frontendUrl = this.config.get<string>('frontendUrl');

    if ('requiresTwoFactor' in result && result.requiresTwoFactor) {
      return res.redirect(`${frontendUrl}/login?tempToken=${result.tempToken}&twoFactor=true`);
    }

    return res.redirect(
      `${frontendUrl}/oauth-callback?accessToken=${result.accessToken}&refreshToken=${result.refreshToken}`,
    );
  }
}
