import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';

export class CreateBulkUploadSummaryLog {
  @IsNotEmpty()
  @IsEnum(BulkUploadEntityType)
  entity_type: BulkUploadEntityType;

  @IsNotEmpty()
  @IsNumber()
  total: number;

  @IsOptional()
  @IsNumber()
  success?: number;

  @IsOptional()
  @IsNumber()
  failed?: number;

  @IsOptional()
  @IsUUID('4')
  case_form_mapping_id?: Uuid;
}
