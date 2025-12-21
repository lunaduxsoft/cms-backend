import { IsNotEmpty, IsEnum, IsOptional, IsString } from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';

export class CreateMasterListDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ProductKey)
  product_key?: ProductKey;
}
