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

import { CaseWorkflowUpdateRuleEntity } from './case-workflow-update-rule.entity';
import { CaseWorkflowUpdateActionEntity } from './case-workflow-update-action.entity';

@Entity('case_workflow_update_notification_action')
export class CaseWorkflowUpdateNotificationActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_update_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUpdateRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_update_id' })
  case_workflow_update: CaseWorkflowUpdateRuleEntity;

  @Order()
  @Column()
  case_workflow_update_action_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUpdateActionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_update_action_id' })
  case_workflow_update_action: CaseWorkflowUpdateActionEntity;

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
