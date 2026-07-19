import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AiChatDto {
  @ApiProperty({ example: "Show customers who haven't had any activity in 30 days" })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({ required: false, description: 'Existing conversation id to continue, omit to start a new one' })
  @IsOptional()
  @IsString()
  conversationId?: string;
}
