import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalFormFieldCopyDownDto } from 'src/api/forms-and-fields/form-field-copy-down/dto/minimal-form-field-copy-down.dto';
import { FormFieldPermissionListDto } from 'src/api/forms-and-fields/form-field-permission/dto/common-form-field-permission-list';
import { MinimalFormFieldDependencyDto } from 'src/common/dto/minimal-form-field-dependency.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

class FieldDto {
  @Expose()
  id: Uuid;

  @Expose()
  type: string;

  @Expose()
  @Type(() => MinimalObjectDto)
  options: MinimalObjectDto[];
}

class AttachmentDto {
  @Expose()
  id: Uuid;

  @Expose()
  filename: string;

  @Expose()
  key: string;

  @Expose()
  mimetype: string;
}

class FormFieldDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  name: string;

  @Expose()
  tooltip: string;

  @Expose()
  validation_rules: any; // Keep flexible or create a nested class if you want

  @Expose()
  default_value: string;

  @Expose()
  @Type(() => FieldDto)
  field: FieldDto;

  @Expose()
  submittedValue?: string;

  @Expose()
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];

  @Expose()
  @Type(() => FormFieldPermissionListDto)
  permissions: FormFieldPermissionListDto;

  @Expose()
  @Type(() => MinimalFormFieldDependencyDto)
  form_field_dependency?: MinimalFormFieldDependencyDto;

  @Expose()
  @Type(() => MinimalFormFieldCopyDownDto)
  form_field_copy_down_to?: MinimalFormFieldCopyDownDto;
}

class PageDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  sequence_order: number;

  @Expose()
  @Type(() => FormFieldDto)
  formFields: FormFieldDto[];
}

export class IndividualFormSubmissionDto {
  @Expose()
  form_submission_id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  @Type(() => PageDto)
  pages: PageDto[];
}
