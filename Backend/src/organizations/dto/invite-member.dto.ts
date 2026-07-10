import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class InviteMemberDto {
  @ApiProperty({ example: 'newmember@acme.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ enum: Role, example: Role.SALES, required: false, default: Role.SALES })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
