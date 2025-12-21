import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { FormEntryType } from 'src/constants/enums/form-fields.enum';
import { ProductKey } from 'src/constants/enums/system.enums';

export class UpdateFormDto {
  @ApiProperty({ enum: ProductKey })
  @IsOptional()
  @IsEnum(ProductKey)
  product_key: ProductKey;

  @ApiProperty()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: FormEntryType })
  @IsOptional()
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
