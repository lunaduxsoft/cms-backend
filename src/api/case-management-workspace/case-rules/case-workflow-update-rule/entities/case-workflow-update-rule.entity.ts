import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  RuleTriggerType,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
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
import { CaseWorkflowUpdateConditionEntity } from './case-workflow-update-condition.entity';
import { CaseWorkflowUpdateNotificationActionEntity } from './case-workflow-update-notification-action.entity';
import { CaseWorkflowUpdateTriggerConditionEntity } from './case-workflow-update-trigger-condition.entity';

@Entity('case_workflow_update_rule')
export class CaseWorkflowUpdateRuleEntity extends BaseModel {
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
  @Column({ type: 'text', nullable: true })
  rule_trigger: RuleTriggerType;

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
    () => CaseWorkflowUpdateTriggerConditionEntity,
    (action) => action.case_workflow_update,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_update_trigger_condition: CaseWorkflowUpdateTriggerConditionEntity[];

  @OneToMany(
    () => CaseWorkflowUpdateConditionEntity,
    (rule) => rule.case_workflow_update,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_update_condition: CaseWorkflowUpdateConditionEntity[];

  @OneToMany(
    () => CaseWorkflowUpdateNotificationActionEntity,
    (action) => action.case_workflow_update,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_update_notification_action: CaseWorkflowUpdateNotificationActionEntity[];
}
