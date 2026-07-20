import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateCampaignDto {
  @ApiProperty({ example: 'Q3 Re-engagement' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ required: false, description: 'Default template id for emails sent under this campaign' })
  @IsOptional()
  @IsString()
  templateId?: string;
}

export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {}
