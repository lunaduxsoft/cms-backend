import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import {
  EmailStatus,
  EmailTemplateType,
} from 'src/constants/enums/system.enums';

export class EmailLogListDto {
  @Expose()
  id: Uuid;

  // @Expose()
  // user_id: Uuid;

  @Expose()
  recipient_email: string;

  @Expose()
  subject: string;

  @Expose()
  status: EmailStatus;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}
