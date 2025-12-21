import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { CaseAsigneeType } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseWorkflowUserLevelEntity } from '../../case-workflow-manager/entities/case-workflow-user-level.entity';

@Entity('case_assignment')
export class CaseAssignmentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  case_group_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupLevelEntity)
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_user_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUserLevelEntity)
  @JoinColumn({ name: 'case_user_level_id' })
  case_user_level?: CaseWorkflowUserLevelEntity;

  @Order()
  @Column({ type: 'text' })
  assignee_type: CaseAsigneeType;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_group_id?: Uuid;

  @Order()
  @ManyToOne(() => GroupEntity)
  @JoinColumn({ name: 'assigned_group_id' })
  assigned_group?: GroupEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_user_id' })
  assigned_user?: UserEntity;

  @Order()
  @Column({ type: 'boolean', default: true })
  is_active: boolean;
}
