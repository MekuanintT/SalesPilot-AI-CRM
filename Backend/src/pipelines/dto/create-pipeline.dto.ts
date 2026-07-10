import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePipelineDto {
  @ApiProperty({ example: 'Enterprise Sales Pipeline' })
  @IsString()
  @IsNotEmpty()
  name: string;
}
