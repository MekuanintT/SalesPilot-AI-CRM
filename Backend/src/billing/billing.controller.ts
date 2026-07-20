import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { BillingService } from './billing.service';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('organizations/:id/billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post('checkout')
  @ApiOperation({ summary: 'Start a Stripe Checkout session for a plan upgrade (OWNER/ADMIN only)' })
  checkout(@Param('id') orgId: string, @CurrentUser() user: any, @Body() dto: CreateCheckoutSessionDto) {
    return this.billingService.createCheckoutSession(orgId, user.email, dto);
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Get the current subscription status' })
  getSubscription(@Param('id') orgId: string) {
    return this.billingService.getSubscription(orgId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Post('cancel')
  @ApiOperation({ summary: 'Cancel the current subscription (OWNER/ADMIN only)' })
  cancel(@Param('id') orgId: string) {
    return this.billingService.cancelSubscription(orgId);
  }
}