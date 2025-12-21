import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { EmailTemplateType } from 'src/constants/enums/system.enums';

export class EmailTemplateListDto {
  @Expose()
  id: Uuid;

  @Expose()
  template_type: EmailTemplateType;

  @Expose()
  subject: string;

  @Expose()
  is_active: boolean;
}
