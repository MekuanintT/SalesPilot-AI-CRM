import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MeetingSummaryDto {
  @ApiProperty({ example: 'Rep: Thanks for joining... Customer: Sure, so our main concern is...' })
  @IsString()
  @IsNotEmpty()
  transcript: string;

  @ApiProperty({ required: false, description: 'Meeting id to attach this summary\'s context to' })
  @IsOptional()
  @IsString()
  meetingId?: string;
}
