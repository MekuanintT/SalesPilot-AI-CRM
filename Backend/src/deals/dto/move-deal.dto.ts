import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MoveDealDto {
  @ApiProperty({ description: 'Target stage id to move this deal to' })
  @IsString()
  @IsNotEmpty()
  stageId: string;
}
