import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseWorkflowCreationConditionEntity } from './case-workflow-creation-condition.entity';
import { CaseWorkflowCreationNotificationActionEntity } from './case-workflow-creation-notification-action.entity';

@Entity('case_workflow_creation_rule')
export class CaseWorkflowCreationRuleEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ type: 'int', unique: true, nullable: true })
  sequence_order: number;

  @Order()
  @Column({ type: 'text' })
  trigger_filter: TriggerFilterType;

  @Order()
  @Column({ nullable: true })
  criteria_pattern?: string;

  @Order()
  @Column({ default: true })
  is_active: boolean;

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

  @OneToMany(
    () => CaseWorkflowCreationConditionEntity,
    (rule) => rule.case_workflow_creation,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_creation_condition: CaseWorkflowCreationConditionEntity[];

  @OneToMany(
    () => CaseWorkflowCreationNotificationActionEntity,
    (action) => action.case_workflow_creation,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_creation_notification_action: CaseWorkflowCreationNotificationActionEntity[];
}
