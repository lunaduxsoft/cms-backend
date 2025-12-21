import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateTagDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
