import { Uuid } from 'src/common/types/common.type';

export class FormFieldValueDto {
  rawValue: any;
  filenames?: string[];
  text_value?: string;
  number_value?: number;
  boolean_value?: boolean;
  date_value?: Date;
  selected_id?: Uuid[];
}
