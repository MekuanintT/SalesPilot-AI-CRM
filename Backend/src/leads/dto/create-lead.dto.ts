import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { LeadPriority, LeadStage } from '@prisma/client';

export class CreateLeadDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  contactId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  companyId?: string;

  @ApiProperty({ example: 5000, required: false })
  @IsOptional()
  @IsNumber()
  dealValue?: number;

  @ApiProperty({ example: 40, required: false, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  probability?: number;

  @ApiProperty({ example: 'Website', required: false })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiProperty({ enum: LeadStage, required: false, default: LeadStage.NEW })
  @IsOptional()
  @IsEnum(LeadStage)
  stage?: LeadStage;

  @ApiProperty({ enum: LeadPriority, required: false, default: LeadPriority.MEDIUM })
  @IsOptional()
  @IsEnum(LeadPriority)
  priority?: LeadPriority;

  @ApiProperty({ required: false, description: 'User id to assign this lead to' })
  @IsOptional()
  @IsString()
  assignedUserId?: string;
}
