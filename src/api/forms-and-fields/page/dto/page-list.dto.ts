import { Expose } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class PageListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  sequence_order: number;

  @Expose()
  created_at: string;

  @Expose()
  form_types: MinimalObjectDto[];
}
