import { IsBoolean, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateCountryDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  short_name: string;

  @IsString()
  @IsNotEmpty()
  country_code: string;

  @IsString()
  timezone: string;

  @IsString()
  utc_offset: string;

  @IsOptional()
  @IsString()
  reference_id?: string;
}
