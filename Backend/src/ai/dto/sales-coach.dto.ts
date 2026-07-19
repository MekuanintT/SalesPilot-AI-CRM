import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SalesCoachDto {
  @ApiProperty({ example: 'How can I close this deal before end of quarter?' })
  @IsString()
  @IsNotEmpty()
  question: string;

  @ApiProperty({ required: false, description: 'Deal id to analyze (pulls notes, activities, value, stage)' })
  @IsOptional()
  @IsString()
  dealId?: string;
}
