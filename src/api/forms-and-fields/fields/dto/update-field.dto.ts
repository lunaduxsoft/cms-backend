import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FieldOptionDto } from './field-option.dto';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateFieldDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name?: string;

  @ApiProperty({ enum: FieldType })
  @IsOptional()
  @IsEnum(FieldType)
  type?: FieldType;

  @ApiProperty({ type: FieldOptionDto })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, {
    message:
      'At least one option is required for dropdowns, radios, and checkboxes',
  })
  @ValidateNested({ each: true })
  @Type(() => FieldOptionDto)
  options?: FieldOptionDto[];

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
