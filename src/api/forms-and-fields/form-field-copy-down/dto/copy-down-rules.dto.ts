import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';

export class CopyDownRulesDto {
  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  copy_as_is?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  set_value?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  greater_than_or_equal_to_selected_date?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  lesser_than_or_equal_to_selected_date?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  greater_than_selected_date?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  lesser_than_selected_date?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  value_to_be_selected?: boolean;
}
