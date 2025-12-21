import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateCountryDto {
  @IsString()
  @IsOptional()
  name: string;

  @IsString()
  @IsOptional()
  short_name: string;

  @IsString()
  @IsOptional()
  country_code: string;

  @IsString()
  @IsOptional()
  timezone: string;

  @IsString()
  @IsOptional()
  utc_offset: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsBoolean()
  @IsOptional()
  is_active: boolean;
}
