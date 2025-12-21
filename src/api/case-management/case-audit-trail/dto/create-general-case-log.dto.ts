import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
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

export class CreateGeneralCaseLogDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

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
  @IsEnum(ActionCategory)
  action_category: ActionCategory;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ActionType)
  action_type: ActionType;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  incident_status?: boolean;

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
  case_sub_status_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsString()
  remarks?: string;
}
