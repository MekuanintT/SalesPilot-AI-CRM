import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateNoteDto {
  @ApiProperty({ example: 'Had a great call, they want to move forward next month.' })
  @IsString()
  @IsNotEmpty()
  content: string;
}
