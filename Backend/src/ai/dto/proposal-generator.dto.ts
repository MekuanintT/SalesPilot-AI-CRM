import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ProposalGeneratorDto {
  @ApiProperty({ required: false, description: 'Deal id to base pricing/scope on' })
  @IsOptional()
  @IsString()
  dealId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ required: false, example: 'Focus on the onboarding timeline, they need to launch by Q3.' })
  @IsOptional()
  @IsString()
  notes?: string;
}
