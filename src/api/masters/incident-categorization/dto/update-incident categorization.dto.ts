import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateIncidentCategorizationDto {
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  description?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
