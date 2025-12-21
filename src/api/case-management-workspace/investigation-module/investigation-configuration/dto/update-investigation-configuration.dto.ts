import { IsBoolean, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateInvestigationConfigurationDto {
  @IsOptional()
  @IsBoolean()
  is_enabled: boolean;

  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsOptional()
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  form_ids: Uuid[];

  @IsOptional()
  @IsUUID('4')
  group_id: Uuid;
}
