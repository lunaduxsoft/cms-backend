import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';

export class ProductKeyFilterDto {
  @ApiProperty()
  @IsOptional()
  @IsEnum(ProductKey)
  productKey: ProductKey;
}
