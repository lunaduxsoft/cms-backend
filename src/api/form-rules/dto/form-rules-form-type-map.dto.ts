import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsUUID,
  IsNumber,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class FormRulesFormMapDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}

export class FormRulesFormTypeMapDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormRulesFormMapDto)
  form_mapping: FormRulesFormMapDto[];
}
