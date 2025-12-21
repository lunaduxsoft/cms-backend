import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { FormEntryType } from 'src/constants/enums/form-fields.enum';
import { ProductKey } from 'src/constants/enums/system.enums';

export class CreateFormDto {
  @ApiProperty({ enum: ProductKey })
  @IsNotEmpty()
  @IsEnum(ProductKey)
  product_key: ProductKey;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: FormEntryType })
  @IsNotEmpty()
  @IsEnum(FormEntryType)
  form_entry_type: FormEntryType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  version?: string;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  form_type_ids: Uuid[];
}
