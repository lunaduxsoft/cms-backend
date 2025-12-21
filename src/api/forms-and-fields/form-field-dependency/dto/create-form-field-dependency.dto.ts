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

export class CreateFormFieldDependencyDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  control_field_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  dependent_field_id: Uuid;

  @ApiProperty({ enum: FormFieldDependencyOperator })
  @IsNotEmpty()
  @IsEnum(FormFieldDependencyOperator)
  trigger_operator: FormFieldDependencyOperator;

  @ApiProperty()
  @IsNotEmpty()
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
