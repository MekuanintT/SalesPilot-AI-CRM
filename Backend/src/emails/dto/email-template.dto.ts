import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateEmailTemplateDto {
  @ApiProperty({ example: 'Follow-up after demo' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Great meeting you, {{firstName}}!' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({ example: '<p>Hi {{firstName}}, thanks for your time today...</p>' })
  @IsString()
  @IsNotEmpty()
  body: string;
}

export class UpdateEmailTemplateDto extends PartialType(CreateEmailTemplateDto) {}
