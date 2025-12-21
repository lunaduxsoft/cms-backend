import { FieldType } from 'aws-sdk/clients/iot';
import { Expose, Type } from 'class-transformer';
import { MinimalFormFieldCopyDownDto } from 'src/api/forms-and-fields/form-field-copy-down/dto/minimal-form-field-copy-down.dto';
import { SubFormConfigurationDto } from 'src/api/forms-and-fields/form-field/dto/subform-configuration.dto';
import { ValidationRulesDto } from 'src/api/forms-and-fields/form-field/dto/validation-rules.dto';
import { MinimalFormFieldDependencyDto } from 'src/common/dto/minimal-form-field-dependency.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

class FieldDto {
  @Expose()
  id: Uuid;

  @Expose()
  type: FieldType;

  @Expose()
  @Type(() => MinimalObjectDto)
  options?: MinimalObjectDto[];
}

class FormFieldsDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  name: string;

  @Expose()
  tooltip: string;

  @Expose()
  default_value: string;

  @Expose()
  isQuickAddEnabled: boolean;

  @Expose()
  @Type(() => ValidationRulesDto)
  validation_rules?: ValidationRulesDto;

  @Expose()
  @Type(() => SubFormConfigurationDto)
  subform_configuration?: SubFormConfigurationDto;

  @Expose()
  @Type(() => FieldDto)
  field: FieldDto;

  @Expose()
  @Type(() => MinimalFormFieldDependencyDto)
  form_field_dependency?: MinimalFormFieldDependencyDto;

  @Expose()
  @Type(() => MinimalFormFieldCopyDownDto)
  form_field_copy_down_to?: MinimalFormFieldCopyDownDto;
}

class PageDto {
  @Expose()
  sequence_order: number;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  @Type(() => FormFieldsDto)
  formFields: FormFieldsDto[];
}

export class FormFetchDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  @Type(() => PageDto)
  pages: PageDto[];
}
