import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Enable2faDto {
  @ApiProperty({ example: '123456', description: '6-digit code from authenticator app' })
  @IsString()
  @Length(6, 6)
  code: string;
}

export class Verify2faLoginDto {
  @ApiProperty({ description: 'Temporary 2FA session token returned from /auth/login' })
  @IsString()
  tempToken: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(6, 6)
  code: string;
}
