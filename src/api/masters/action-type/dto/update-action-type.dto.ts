import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateActionTypeDto {
  @IsOptional()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsNotEmpty()
  description?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
