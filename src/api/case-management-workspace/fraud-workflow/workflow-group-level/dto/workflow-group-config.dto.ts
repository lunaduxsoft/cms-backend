import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import { IsOptional, IsBoolean } from 'class-validator';

export class WorkflowGroupConfigDto {
  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  allow_parallel_case_access?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  assign_to_group_bucket?: boolean;
}
