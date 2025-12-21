import {
  IsBoolean,
  IsJSON,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { ValidationRulesDto } from './validation-rules.dto';
import { Uuid } from 'src/common/types/common.type';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFormFieldDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  field_id?: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  page_id: Uuid;

  @ApiProperty({ type: ValidationRulesDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ValidationRulesDto)
  validation_rules?: ValidationRulesDto;

  @ApiProperty()
  @IsOptional()
  @IsString()
  default_value?: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isQuickAddEnabled?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsString()
  tooltip?: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_internal_form_field?: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
