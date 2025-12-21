import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class CreateProductTypeDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  description?: string;
}
