import { IsNotEmpty, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MfaVerifyDto {
  @ApiProperty({
    example: '123456',
    description: 'TOTP code (6 digits)',
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  code!: string;
}
