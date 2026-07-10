import { IsArray, IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMeetingDto {
  @ApiProperty({ example: 'Discovery call with Acme Corp' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: '2026-08-01T15:00:00.000Z' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-08-01T15:30:00.000Z' })
  @IsDateString()
  endTime: string;

  @ApiProperty({ example: 'https://meet.google.com/abc-defg-hij', required: false })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ example: ['jane@acme.com'], required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attendees?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  dealId?: string;
}
