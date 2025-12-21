import { Expose } from 'class-transformer';
import { Uuid } from '../types/common.type';

export class MinimalObjectDto {
  @Expose()
  id?: Uuid;

  @Expose()
  name?: string;
}
