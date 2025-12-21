import { Expose, Type } from 'class-transformer';
import { FormDto } from 'src/api/forms-and-fields/form/dto/form.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class InvestigationFormDto {
  @Expose()
  id: Uuid;

  @Expose()
  is_enabled: boolean;

  @Expose()
  @Type(() => FormDto)
  form: FormDto;
}
