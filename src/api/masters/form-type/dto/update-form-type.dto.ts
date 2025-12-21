import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';

export class UpdateFormTypeDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  reference_id?: string;

  @ApiProperty({ enum: ProductKey })
  @IsOptional()
  @IsEnum(ProductKey)
  product_key: ProductKey;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  description?: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
