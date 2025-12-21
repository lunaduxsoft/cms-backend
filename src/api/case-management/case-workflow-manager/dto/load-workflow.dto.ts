import { Expose, Type } from 'class-transformer';
import { SetCtaConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/dto/set-cta-config.dto';
import { Uuid } from 'src/common/types/common.type';

class WorkflowUserLevelDto {
  @Expose() id: Uuid;

  @Expose() sequence_order: number;

  @Expose() isEnabled: boolean;

  @Expose() assigned_actor: string;

  @Expose() assigned_role: string | null;

  @Expose() user_id: Uuid | null;

  @Expose()
  @Type(() => SetCtaConfigDto)
  set_cta_config: SetCtaConfigDto[];

  @Expose() set_cta: string | null;
}

class WorkflowUserTatLevelDto {
  @Expose() id: Uuid;

  @Expose() tat_days: number;
}

class GroupDto {
  @Expose() id: Uuid;
}

class WorkflowGroupConditionDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  logical_operator: string;

  @Expose()
  column_name: string;

  @Expose()
  column_id: Uuid;

  @Expose()
  operator: string;

  @Expose()
  values: Uuid[];
}

class WorkflowGroupDocumentDto {
  @Expose() id: Uuid;

  @Expose() name: string;

  @Expose() description: string;

  @Expose() isMandatory: boolean;
}

class WorkflowGroupLevelDto {
  @Expose() id: Uuid;

  @Expose() sequence_order: number;

  @Expose() criteria_pattern: string | null;

  @Expose() execute_group_action: string | null;

  @Expose()
  @Type(() => GroupDto)
  group: GroupDto;

  @Expose()
  @Type(() => WorkflowUserLevelDto)
  workflow_user_level: WorkflowUserLevelDto[];

  @Expose()
  @Type(() => WorkflowUserTatLevelDto)
  workflow_user_tat_level: WorkflowUserTatLevelDto[];

  @Expose()
  @Type(() => WorkflowGroupDocumentDto)
  workflow_group_document: WorkflowGroupDocumentDto[];

  @Expose()
  @Type(() => WorkflowGroupConditionDto)
  workflow_group_condition: WorkflowGroupConditionDto[];
}

export class LoadWorkflowDto {
  @Expose() id: Uuid;

  @Expose() name: string;

  @Expose() description: string;

  @Expose() sequence_order: number;

  @Expose() trigger_event: string;

  @Expose() criteria_pattern: string;

  @Expose()
  @Type(() => WorkflowGroupLevelDto)
  workflow_group_level: WorkflowGroupLevelDto[];
}
