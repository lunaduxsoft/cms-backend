import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';

export class CreateFormTypeDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  reference_id?: string;

  @ApiProperty({ enum: ProductKey })
  @IsNotEmpty()
  @IsEnum(ProductKey)
  product_key: ProductKey;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  description?: string;
}
