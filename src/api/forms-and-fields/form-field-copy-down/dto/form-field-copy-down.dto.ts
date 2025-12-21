import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { CopyDownRulesDto } from './copy-down-rules.dto';
import { ApiProperty } from '@nestjs/swagger';
import { StopType } from 'aws-sdk/clients/ssm';

export class FormFieldCopyDownDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  copy_from_form_id: Uuid;

  @ApiProperty()
  @Expose()
  copy_from_field_id: Uuid;

  @ApiProperty()
  @Expose()
  copy_to_form_type_id?: Uuid;

  @ApiProperty()
  @Expose()
  copy_to_form_id?: Uuid;

  @ApiProperty()
  @Expose()
  copy_to_field_id: Uuid;

  @ApiProperty()
  @Expose()
  is_roll_over: boolean;

  @ApiProperty({ type: CopyDownRulesDto })
  @Expose()
  @Type(() => CopyDownRulesDto)
  rules: CopyDownRulesDto;

  @ApiProperty()
  @Expose()
  value?: any;

  @ApiProperty()
  @Expose()
  stop_type?: StopType;

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
