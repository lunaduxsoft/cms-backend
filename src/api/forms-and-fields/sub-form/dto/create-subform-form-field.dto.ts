import { ApiProperty } from '@nestjs/swagger';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { ValidationRulesDto } from '../../form-field/dto/validation-rules.dto';

export class CreateSubFormFormFieldDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  field_id?: Uuid;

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
  @IsString()
  tooltip?: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
