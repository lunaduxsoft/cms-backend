import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { NotificationActionType } from 'src/constants/enums/system.enums';

import { CaseWorkflowTimeTriggerRuleEntity } from './case-workflow-time-trigger-rule.entity';
import { CaseWorkflowTimeTriggerActionEntity } from './case-workflow-time-trigger-action.entity';

@Entity('case_workflow_time_trigger_notification_action')
export class CaseWorkflowTimeTriggerNotificationActionEntity {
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
  @Column()
  case_workflow_time_trigger_action_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowTimeTriggerActionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_time_trigger_action_id' })
  case_workflow_time_trigger_action: CaseWorkflowTimeTriggerActionEntity;

  @Order()
  @Column({ type: 'text' })
  notification_action_type: NotificationActionType;

  @Order()
  @Column({ default: false })
  notify_assigned_user: boolean;

  @Order()
  @Column({ default: false })
  notify_department_head: boolean;

  @Order()
  @Column({ type: 'uuid', array: true, nullable: true })
  user_ids: Uuid[];

  @Order()
  @Column({ type: 'text', array: true, nullable: true })
  custom_email: string[];

  @Order()
  @Column()
  subject: string;

  @Order()
  @Column()
  body: string;
}
