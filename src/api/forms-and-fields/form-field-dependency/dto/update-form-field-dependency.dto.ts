import { Uuid } from 'src/common/types/common.type';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { FormFieldDependencyOperator } from 'src/constants/enums/form-fields.enum';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateFormFieldDependencyDto {
  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  control_field_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  dependent_field_id: Uuid;

  @ApiProperty({ enum: FormFieldDependencyOperator })
  @IsOptional()
  @IsEnum(FormFieldDependencyOperator)
  trigger_operator: FormFieldDependencyOperator;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  trigger_value: string[];

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  is_mandatory: boolean;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  set_value: string[];
}
