import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { LeadStage } from '@prisma/client';

export class UpdateLeadStageDto {
  @ApiProperty({ enum: LeadStage, example: LeadStage.QUALIFIED })
  @IsEnum(LeadStage)
  stage: LeadStage;
}
