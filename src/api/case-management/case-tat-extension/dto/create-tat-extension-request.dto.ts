import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { TatType } from 'src/constants/enums/case-management/tat.enums';

export class CreateTatExtensionRequestDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsEnum(TatType)
  tat_type: TatType;

  @ValidateIf((o) => o.tat_type === TatType.SUB_STATUS_TAT)
  @IsNotEmpty()
  @IsUUID('4')
  case_sub_status_tat_tracker_id?: Uuid;

  @ValidateIf((o) => o.tat_type === TatType.USER_TAT)
  @IsNotEmpty()
  @IsUUID('4')
  case_user_tat_id?: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  approver_user_id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  tat_extension_days: number;

  @IsNotEmpty()
  @IsString()
  requester_remark: string;
}
