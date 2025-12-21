import { IsEnum, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCaseStepLogDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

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
  @IsEnum(UserLevelCta)
  cta_type: UserLevelCta;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  performed_by_user_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_remark_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_status_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  group_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  assigned_to_user_id?: Uuid;
}
