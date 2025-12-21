import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ProductKey } from 'src/constants/enums/system.enums';

export class CreateSubFormDto {
  @ApiProperty({ enum: ProductKey })
  @IsUUID('4')
  @IsNotEmpty()
  parent_page_id: Uuid;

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

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
