import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateOrganizationDto {
  @ApiProperty({ example: 'Acme Incorporated', required: false })
  @IsOptional()
  @IsString()
  name?: string;
}
