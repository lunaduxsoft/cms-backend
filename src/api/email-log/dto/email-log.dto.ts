import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import {
  EmailStatus,
  EmailTemplateType,
} from 'src/constants/enums/system.enums';

export class EmailLogDto {
  @Expose()
  id: Uuid;

  // @Expose()
  // user_id: Uuid;

  @Expose()
  recipient_email: string;

  @Expose()
  subject: string;

  @Expose()
  body: string;

  @Expose()
  status: EmailStatus;

  @Expose()
  error_message: string;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}
