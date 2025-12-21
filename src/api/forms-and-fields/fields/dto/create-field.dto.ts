import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { FieldType } from 'src/constants/enums/form-fields.enum';

export class CreateFieldDto {
  // @IsNotEmpty()
  // @IsEnum(ProductType)
  // product_type: ProductType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsEnum(FieldType)
  type: FieldType;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1, {
    message:
      'At least one option is required for dropdowns, radios, and checkboxes',
  })
  options?: string[];
}
