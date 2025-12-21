import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class LoginDto {
  @Expose()
  id?: Uuid;

  @Expose()
  email_id?: string;

  @Expose()
  first_name?: string;

  @Expose()
  middle_name?: string;

  @Expose()
  last_name?: string;

  @Expose()
  tenant?: string;
}
