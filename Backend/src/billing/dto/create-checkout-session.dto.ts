import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCheckoutSessionDto {
  @ApiProperty({
    description: 'Stripe Price ID for the plan being purchased (create one in the Stripe test dashboard first)',
    example: 'price_1AbCdEfGhIjKlMnOpQrStUv',
  })
  @IsString()
  @IsNotEmpty()
  priceId: string;

  @ApiProperty({
    enum: ['STARTER', 'PRO', 'ENTERPRISE'],
    description: 'Which plan this checkout is for - stored in Stripe session metadata so the webhook knows what to set on success',
  })
  @IsIn(['STARTER', 'PRO', 'ENTERPRISE'])
  plan: 'STARTER' | 'PRO' | 'ENTERPRISE';
}