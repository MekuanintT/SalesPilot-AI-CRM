import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Acme Corp' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'acme.com', required: false })
  @IsOptional()
  @IsString()
  domain?: string;

  @ApiProperty({ example: 'Manufacturing', required: false })
  @IsOptional()
  @IsString()
  industry?: string;

  @ApiProperty({ example: '51-200 employees', required: false })
  @IsOptional()
  @IsString()
  size?: string;

  @ApiProperty({ example: '123 Main St, Springfield', required: false })
  @IsOptional()
  @IsString()
  address?: string;
}
