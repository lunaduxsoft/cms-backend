import { IsBoolean, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateNoticeConfigurationDto {
  @IsNotEmpty()
  @IsBoolean()
  is_enabled: boolean;

  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsBoolean()
  is_inside_case: boolean;
}
