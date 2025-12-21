import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';

export class UpdateMasterListDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  @IsEnum(ProductKey)
  product_key?: ProductKey;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
