import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { CopyDownRulesDto } from './copy-down-rules.dto';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { StopType } from 'src/constants/enums/form-fields.enum';

export class UpdateFormFieldCopyDownDto {
  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  copy_from_form_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  copy_from_field_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  copy_to_form_type_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  copy_to_form_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  copy_to_field_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_roll_over: boolean;

  @ApiProperty({ type: CopyDownRulesDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CopyDownRulesDto)
  rules: CopyDownRulesDto;

  @ApiProperty()
  @IsOptional()
  value: any;

  @ApiProperty()
  @IsOptional()
  @IsEnum(StopType)
  stop_type?: StopType;
}
