import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';

class CaseStepStatusProgressDto {
  @ApiProperty()
  @Expose()
  step_status: string;

  @ApiProperty()
  @Expose()
  started_at: Date;

  @ApiProperty()
  @Expose()
  completed_at: Date | null;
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

class CaseUserLevelProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  assigned_actor: string;

  @ApiProperty()
  @Expose()
  assigned_role: string;

  @ApiProperty()
  @Expose()
  @Type(() => AssignedUserDto)
  assigned_user: AssignedUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseUserTatDto)
  case_user_tat: CaseUserTatDto[];

  @ApiProperty()
  @Expose()
  @Type(() => CaseStepStatusProgressDto)
  case_step_status: CaseStepStatusProgressDto;
}

class CaseGroupLevelProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseUserLevelProgressDto)
  case_user_level: CaseUserLevelProgressDto;
}

class CaseWorkflowProgressDto {
  @ApiProperty()
  @Expose()
  @Type(() => CaseGroupLevelProgressDto)
  case_group_level: CaseGroupLevelProgressDto;
}

export class ViewWorkflowProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => CaseWorkflowProgressDto)
  case_workflow: CaseWorkflowProgressDto;
}
