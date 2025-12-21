import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateNoticeConfigurationDto {
  @IsOptional()
  @IsBoolean()
  is_enabled: boolean;

  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsOptional()
  @IsUUID('4')
  form_id: Uuid;

  @IsOptional()
  @IsBoolean()
  is_inside_case: boolean;
}
