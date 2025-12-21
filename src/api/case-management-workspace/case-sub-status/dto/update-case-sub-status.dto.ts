import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateCaseSubStatusDto {
  @IsOptional()
  @IsUUID('4')
  case_status_id: Uuid;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  tat_days?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
