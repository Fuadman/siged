import { IsNotEmpty, IsString, IsOptional, IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'teacher' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Role for teachers' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: ['perm-uuid-1', 'perm-uuid-2'], required: false })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  permissionIds?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  institutionId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  parentRoleId?: string;
}
