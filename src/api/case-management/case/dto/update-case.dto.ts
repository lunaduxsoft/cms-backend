import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateCaseDto {
  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  incident_categorization_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_status_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_sub_status_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  case_tat_action_date?: Date;

  @ApiProperty()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  tat_due_date?: Date;
}
