import { Expose } from 'class-transformer';
import { Uuid } from '../types/common.type';
import { FormEntryType } from 'src/constants/enums/form-fields.enum';

export class MinimalFormDto {
  @Expose()
  id?: Uuid;

  @Expose()
  name: string;

  @Expose()
  form_entry_type: FormEntryType;
}
