import { IsEmail, IsObject, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendEmailDto {
  @ApiProperty({ example: 'jane@acme.com' })
  @IsEmail()
  toEmail: string;

  @ApiProperty({ required: false, description: 'Use a saved template instead of raw subject/body' })
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  campaignId?: string;

  @ApiProperty({ required: false, example: 'Following up on our call' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty({ required: false, example: '<p>Hi there...</p>' })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiProperty({
    required: false,
    example: { firstName: 'Jane' },
    description: 'Values to substitute into {{variable}} placeholders in the subject/body',
  })
  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;
}
