import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';
import { CaseWorkflowTimeTriggerRuleEntity } from './case-workflow-time-trigger-rule.entity';
import { CaseWorkflowTimeTriggerNotificationActionEntity } from './case-workflow-time-trigger-notification-action.entity';

@Entity('case_workflow_time_trigger_action')
export class CaseWorkflowTimeTriggerActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_time_trigger_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowTimeTriggerRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_time_trigger_id' })
  case_workflow_time_trigger: CaseWorkflowTimeTriggerRuleEntity;

  @Order()
  @Column({ type: 'text' })
  action_type: CaseWorkflowActionType;

  @OneToMany(
    () => CaseWorkflowTimeTriggerNotificationActionEntity,
    (action) => action.case_workflow_time_trigger_action,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_time_trigger_notification_action: CaseWorkflowTimeTriggerNotificationActionEntity[];
}
