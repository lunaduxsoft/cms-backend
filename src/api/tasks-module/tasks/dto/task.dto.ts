import { Expose, Type } from 'class-transformer';
import { FormDto } from 'src/api/forms-and-fields/form/dto/form.dto';
import { Uuid } from 'src/common/types/common.type';

export class TaskDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: Uuid;

  @Expose()
  form_id: Uuid;

  @Expose()
  @Type(() => FormDto)
  form: FormDto;
}
