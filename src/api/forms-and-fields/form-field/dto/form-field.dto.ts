import { Expose, Type } from 'class-transformer';
import { ValidationRulesDto } from './validation-rules.dto';
import { Uuid } from 'src/common/types/common.type';
import { FieldDto } from 'src/api/forms-and-fields/fields/dto/field.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalFormFieldDependencyDto } from 'src/common/dto/minimal-form-field-dependency.dto';
import { MinimalFormFieldCopyDownDto } from 'src/api/forms-and-fields/form-field-copy-down/dto/minimal-form-field-copy-down.dto';
import { FormFieldPermissionListDto } from 'src/api/forms-and-fields/form-field-permission/dto/common-form-field-permission-list';
import { ApiProperty } from '@nestjs/swagger';
import { FormFieldType } from 'src/constants/enums/form-fields.enum';
import { SubFormConfigurationDto } from './subform-configuration.dto';

export class FormFieldDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  form_field_type: FormFieldType;

  @ApiProperty()
  @Expose()
  sub_form_id?: Uuid;

  @ApiProperty({ type: ValidationRulesDto })
  @Expose()
  @Type(() => ValidationRulesDto)
  validation_rules?: ValidationRulesDto;

  @ApiProperty({ type: SubFormConfigurationDto })
  @Expose()
  @Type(() => SubFormConfigurationDto)
  subform_configuration?: SubFormConfigurationDto;

  @ApiProperty()
  @Expose()
  default_value: string;

  @ApiProperty()
  @Expose()
  isQuickAddEnabled: boolean;

  @ApiProperty()
  @Expose()
  tooltip: string;

  @ApiProperty()
  @Expose()
  is_internal_form_field: boolean;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty({ type: FieldDto })
  @Expose()
  @Type(() => FieldDto)
  field: FieldDto;

  @ApiProperty({ type: FormFieldPermissionListDto })
  @Expose()
  @Type(() => FormFieldPermissionListDto)
  permissions?: FormFieldPermissionListDto;

  @ApiProperty({ type: MinimalFormFieldDependencyDto })
  @Expose()
  @Type(() => MinimalFormFieldDependencyDto)
  form_field_dependency?: MinimalFormFieldDependencyDto;

  @ApiProperty({ type: MinimalFormFieldCopyDownDto })
  @Expose()
  @Type(() => MinimalFormFieldCopyDownDto)
  form_field_copy_down_to?: MinimalFormFieldCopyDownDto;
}
