import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateCaseStatusDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
