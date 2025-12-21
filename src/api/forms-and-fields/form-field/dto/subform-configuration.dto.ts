import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsOptional, IsNumber, IsBoolean } from 'class-validator';

export class SubFormConfigurationDto {
  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsNumber()
  min_occurs?: number;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsNumber()
  max_occurs?: number;
}
