import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { FieldPermissionType } from 'src/constants/enums/form-fields.enum';

export class FormFieldPermissionListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty({ enum: FieldPermissionType })
  @Expose()
  permission: FieldPermissionType;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto[];
}
