import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { EmailTemplateType } from 'src/constants/enums/system.enums';

export class EmailTemplateDto {
  @Expose()
  id: Uuid;

  @Expose()
  template_type: EmailTemplateType;

  @Expose()
  subject: string;

  @Expose()
  body: string;

  @Expose()
  placeholders: string[];

  @Expose()
  is_active: boolean;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
