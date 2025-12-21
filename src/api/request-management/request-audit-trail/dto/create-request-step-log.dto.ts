import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import {
  ApprovalLevelCta,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRequestStepLogDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ActionCategory)
  action_category: ActionCategory;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ActionType)
  action_type: ActionType;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ApprovalLevelCta)
  cta_type: ApprovalLevelCta;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  performed_by_user_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  assigned_to_user_id?: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(RequestStatus)
  status: RequestStatus;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  remark?: string;
}
