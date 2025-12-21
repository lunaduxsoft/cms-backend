import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { GroupFormFieldPermissionDto } from './group-form-field-permission.dto';
import { ApiProperty } from '@nestjs/swagger';

export class ManageFormFieldPermissionDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_field_id: Uuid;

  @ApiProperty({ type: GroupFormFieldPermissionDto })
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GroupFormFieldPermissionDto)
  group_permissions: GroupFormFieldPermissionDto[];
}
