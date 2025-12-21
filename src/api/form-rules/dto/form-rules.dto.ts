import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonRuleConditionListDto } from 'src/common/dto/common-rule-condition-list.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

class FormMappingDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  form: MinimalObjectDto;
}
class FormTypeMappingDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto;

  @ApiProperty({ type: FormMappingDto })
  @Expose()
  @Type(() => FormMappingDto)
  form_mapping: FormMappingDto;
}

export class FormRuleDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @Expose()
  criteria_pattern?: string;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty({ type: CommonRuleConditionListDto })
  @Expose()
  @Type(() => CommonRuleConditionListDto)
  form_rule_condition: CommonRuleConditionListDto;

  @ApiProperty({ type: FormTypeMappingDto })
  @Expose()
  @Type(() => FormTypeMappingDto)
  form_type_mapping: FormTypeMappingDto;
}
