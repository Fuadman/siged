import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MfaSetupDto {
  @ApiProperty({
    example: 'iPhone 13',
    description: 'Device name for reference',
    required: false,
  })
  @IsOptional()
  @IsString()
  deviceName?: string;
}
