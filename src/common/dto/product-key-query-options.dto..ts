import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { ProductKey } from 'src/constants/enums/system.enums';

export class ProductKeyParamOptionsDto extends QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsEnum(ProductKey)
  productKey: ProductKey;
}
