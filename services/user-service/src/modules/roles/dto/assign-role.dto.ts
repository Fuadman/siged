import { IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignRoleDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  roleId!: string;

  @ApiProperty({ required: false })
  @IsUUID()
  institutionId?: string;
}
