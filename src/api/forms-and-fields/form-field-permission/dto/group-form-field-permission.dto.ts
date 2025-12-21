import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID, IsEnum } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { FieldPermissionType } from 'src/constants/enums/form-fields.enum';

export class GroupFormFieldPermissionDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  group_id: Uuid;

  @ApiProperty({ enum: FieldPermissionType })
  @IsNotEmpty()
  @IsEnum(FieldPermissionType)
  permission: FieldPermissionType;
}
