import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateTimezoneDto {
  @IsString()
  @IsOptional()
  name: string;

  @IsString()
  @IsOptional()
  offset?: string;

  @IsString()
  @IsOptional()
  region?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsBoolean()
  @IsOptional()
  is_active: boolean;
}
