import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { WorkflowUserLevelEntity } from '../../workflow-user-level/entities/workflow-user-level.entity';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';
import { CaseSubStatusEntity } from 'src/api/case-management-workspace/case-sub-status/entities/case-sub-status.entity';

@Entity('workflow_user_update_case_config')
export class WorkflowUserUpdateCaseConfigEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  workflow_group_id: Uuid;

  @Order()
  @ManyToOne(() => WorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workflow_group_id', referencedColumnName: 'id' })
  workflow_group: WorkflowGroupLevelEntity;

  @Order()
  @Column()
  workflow_user_level_id: Uuid;

  @Order()
  @ManyToOne(() => WorkflowUserLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workflow_user_level_id', referencedColumnName: 'id' })
  workflow_user_level: WorkflowUserLevelEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseStatusEntity)
  @JoinColumn({
    name: 'case_status_id',
    referencedColumnName: 'id',
  })
  case_status?: CaseStatusEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_sub_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseSubStatusEntity)
  @JoinColumn({
    name: 'case_sub_status_id',
    referencedColumnName: 'id',
  })
  case_sub_status?: CaseSubStatusEntity;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;
}
