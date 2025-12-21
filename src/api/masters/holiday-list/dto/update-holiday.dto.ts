import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class UpdateHolidayDto {
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name?: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  date: Date;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
