import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';

export class ExecuteCaseStepDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_step_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(UserLevelCta)
  cta_type: UserLevelCta;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  remark?: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_group_level_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4', { each: true })
  case_group_level_ids?: Uuid[];

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_user_level_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4', { each: true })
  case_user_level_ids?: Uuid[];

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  assign_to_group_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  assign_to_user_id?: Uuid;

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

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_assignment_id: Uuid;
}
