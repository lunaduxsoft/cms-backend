import { Expose, Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CaseUserLevelSnapshotDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  assigned_actor: 'USER' | 'ROLE';

  @Expose()
  assigned_role: string | null;

  @Expose()
  assigned_user_id: Uuid | null;

  @Expose()
  set_cta: string | null;
}

export class CaseGroupLevelSnapshotDto {
  @Expose()
  id: Uuid;

  @Expose()
  group_id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  criteria_pattern: string | null;

  @Expose()
  execute_group_action: string | null;

  @Expose()
  @Type(() => CaseUserLevelSnapshotDto)
  @ValidateNested({ each: true })
  case_user_level: CaseUserLevelSnapshotDto[];
}

export class FraudWorkflowSnapshotDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: Uuid;

  @Expose()
  allowUserTranisiton: boolean;

  @Expose()
  @Type(() => CaseGroupLevelSnapshotDto)
  @ValidateNested({ each: true })
  case_group_level: CaseGroupLevelSnapshotDto[];
}
