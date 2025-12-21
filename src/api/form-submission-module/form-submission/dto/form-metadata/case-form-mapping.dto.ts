import { Expose, Type } from 'class-transformer';
import { MinimalFormDto } from 'src/common/dto/minimal-form.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseFormMappingDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  @Type(() => MinimalFormDto)
  form: MinimalFormDto[];
}
