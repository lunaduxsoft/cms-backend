import { Expose } from 'class-transformer';
import { Uuid } from '../types/common.type';

export class MinimalOptionDto {
  @Expose()
  id?: Uuid;

  @Expose()
  name: string;

  @Expose()
  is_active?: boolean;
}
