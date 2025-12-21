import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { IsSafeRegex } from 'src/utils/decorators/safe-regex.decorator';

export class ValidationRulesDto {
  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  disable?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsNumber()
  minLength?: number;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsNumber()
  maxLength?: number;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsString()
  @IsSafeRegex()
  pattern?: string;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  greater_than_or_equal_to_today?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  lesser_than_or_equal_to_today?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  greater_than_today?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  lesser_than_today?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  current_date?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  highlight?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  validate_unique?: boolean;
}
