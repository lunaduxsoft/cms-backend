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
import { SubFormConfigurationDto } from './subform-configuration.dto';

export class UpdateFormFieldDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  field_id?: Uuid;

  @ApiProperty({ type: ValidationRulesDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ValidationRulesDto)
  validation_rules?: ValidationRulesDto;

  @ApiProperty({ type: ValidationRulesDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SubFormConfigurationDto)
  subform_configuration?: SubFormConfigurationDto;

  @ApiProperty()
  @IsOptional()
  @IsString()
  default_value: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isQuickAddEnabled: boolean;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_internal_form_field: boolean;

  @ApiProperty()
  @IsOptional()
  @IsString()
  tooltip: string;
}
