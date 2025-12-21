import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CaseGroupDocumentDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  isMandatory: boolean;
}

export class CaseActiveStepGroupLevelDto {
  @ApiProperty()
  @Expose()
  case_workflow_id: Uuid;

  @ApiProperty()
  @Expose()
  group_id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  @Type(() => CaseGroupDocumentDto)
  case_group_document: CaseGroupDocumentDto[];
}

export class CaseActiveStepUserLevelDto {
  @ApiProperty()
  @Expose()
  sequence_order: number;
}

export class ActiveCaseStepDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  case_id: Uuid;

  @ApiProperty()
  @Expose()
  case_group_level_id: Uuid;

  @ApiProperty()
  @Expose()
  case_user_level_id: Uuid;

  @ApiProperty()
  @Expose()
  assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  previous_step_id: Uuid;

  @ApiProperty()
  @Expose()
  previous_assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  step_status: string;

  @ApiProperty()
  @Expose()
  @Type(() => CaseActiveStepGroupLevelDto)
  case_group_level: CaseActiveStepGroupLevelDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseActiveStepUserLevelDto)
  case_user_level: CaseActiveStepUserLevelDto;
}
