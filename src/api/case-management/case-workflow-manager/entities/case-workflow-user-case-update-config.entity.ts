import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { CaseWorkflowUserLevelEntity } from './case-workflow-user-level.entity';
import { CaseSubStatusEntity } from 'src/api/case-management-workspace/case-sub-status/entities/case-sub-status.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';

@Entity('case_workflow_user_update_case_config')
export class CaseWorkflowUserUpdateCaseConfigEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_user_level_id: Uuid;

  @Order()
  @OneToOne(() => CaseWorkflowUserLevelEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'case_user_level_id', referencedColumnName: 'id' })
  case_user_level: CaseWorkflowUserLevelEntity;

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
}
