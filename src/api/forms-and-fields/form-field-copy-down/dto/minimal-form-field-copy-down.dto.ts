import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { CopyDownRulesDto } from './copy-down-rules.dto';
import { ApiProperty } from '@nestjs/swagger';
import { StopType } from 'aws-sdk/clients/ssm';

export class MinimalFormFieldCopyDownDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  copy_from_field_id: Uuid;

  @ApiProperty()
  @Expose()
  copy_to_field_id: Uuid;

  @ApiProperty({ type: CopyDownRulesDto })
  @Expose()
  rules: CopyDownRulesDto;

  @ApiProperty()
  @Expose()
  is_roll_over: boolean;

  @ApiProperty()
  @Expose()
  value?: any;

  @ApiProperty()
  @Expose()
  stop_type?: StopType;

  @ApiProperty()
  @Expose()
  copy_down_value?: any;

  @ApiProperty()
  @Expose()
  is_active: boolean;
}
