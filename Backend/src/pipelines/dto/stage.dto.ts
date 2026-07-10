import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';

export class CreateStageDto {
  @ApiProperty({ example: 'Demo Scheduled' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 3 })
  @IsInt()
  order: number;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isWon?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  isLost?: boolean;
}

export class UpdateStageDto extends PartialType(CreateStageDto) {}
