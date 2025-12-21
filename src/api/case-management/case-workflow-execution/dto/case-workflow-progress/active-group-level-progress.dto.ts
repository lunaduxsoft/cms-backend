import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { WorkflowGroupConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-group-level/dto/workflow-group-config.dto';
import { SetCtaConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/dto/set-cta-config.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';

class AssignedUserDto {
  @ApiProperty()
  @Expose()
  first_name: string;

  @ApiProperty()
  @Expose()
  middle_name: string;

  @ApiProperty()
  @Expose()
  last_name: string;
}

class CaseUserTatDto {
  @ApiProperty()
  @Expose()
  tat_days: number;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  tat_due_date: Date;

  // @Expose()
  tat_status: TatStatus;
}

class CaseStepStatus {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  step_status: string;

  @ApiProperty()
  @Expose()
  started_at: Date | null;

  @ApiProperty()
  @Expose()
  completed_at: Date | null;
}

class CaseUserLevelDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  assigned_role: string | null;

  @ApiProperty()
  @Expose()
  assigned_user_id?: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => SetCtaConfigDto)
  set_cta_config: SetCtaConfigDto[];

  @ApiProperty()
  @Expose()
  set_cta: string[];

  @ApiProperty()
  @Expose()
  @Type(() => AssignedUserDto)
  assigned_user?: AssignedUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseUserTatDto)
  case_user_tat: CaseUserTatDto[];

  @ApiProperty()
  @Expose()
  @Type(() => CaseStepStatus)
  latest_case_step_status?: CaseStepStatus;
}

class ActiveCaseGroupLevelDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  @Type(() => WorkflowGroupConfigDto)
  config: WorkflowGroupConfigDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseStepStatus)
  latest_case_step_status?: CaseStepStatus;

  @ApiProperty()
  @Expose()
  @Type(() => CaseUserLevelDto)
  case_user_level: CaseUserLevelDto[];
}

export class ActiveGroupLevelProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  case_id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => ActiveCaseGroupLevelDto)
  case_group_level: ActiveCaseGroupLevelDto;
}
