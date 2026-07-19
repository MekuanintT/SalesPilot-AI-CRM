import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class EmailWriterDto {
  @ApiProperty({ example: 'Write a follow-up email for this lead after our demo call last week.' })
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @ApiProperty({ required: false, description: 'Customer id to pull context from (name, company, etc.)' })
  @IsOptional()
  @IsString()
  customerId?: string;
}
