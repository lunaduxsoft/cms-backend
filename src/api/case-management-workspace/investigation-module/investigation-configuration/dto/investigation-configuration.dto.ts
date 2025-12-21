import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

class InvestigationConfigurationFormMappingDto {
  @Expose()
  form_id: Uuid;
}

export class InvestigationConfigurationDto {
  @Expose()
  id: Uuid;

  @Expose()
  is_enabled: boolean;

  @Expose()
  form_type_id: Uuid;

  @Expose()
  @Type(() => InvestigationConfigurationFormMappingDto)
  investigation_configuration_form_mapping: InvestigationConfigurationFormMappingDto[];

  @Expose()
  group_id: Uuid;

  @Expose()
  is_group_mapped?: boolean;

  @Expose()
  @Type(() => MinimalObjectDto)
  group?: MinimalObjectDto;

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
