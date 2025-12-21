import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { NotificationActionType } from 'src/constants/enums/request-management/request-workflow.enums';

import { RequestWorkflowUpdateRuleEntity } from './request-workflow-update-rule.entity';
import { RequestWorkflowUpdateActionEntity } from './request-workflow-update-action.entity';

@Entity('request_workflow_update_notification_action')
export class RequestWorkflowUpdateNotificationActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  request_workflow_update_id: Uuid;

  @Order()
  @ManyToOne(() => RequestWorkflowUpdateRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_workflow_update_id' })
  request_workflow_update: RequestWorkflowUpdateRuleEntity;

  @Order()
  @Column()
  request_workflow_update_action_id: Uuid;

  @Order()
  @ManyToOne(() => RequestWorkflowUpdateActionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_workflow_update_action_id' })
  request_workflow_update_action: RequestWorkflowUpdateActionEntity;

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
