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
import { RequestWorkflowSubmissionRuleEntity } from './request-workflow-submission-rule.entity';
import { RequestWorkflowSubmissionActionEntity } from './request-workflow-submission-action.entity';

@Entity('request_workflow_submission_notification_action')
export class RequestWorkflowSubmissionNotificationActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  request_workflow_submission_id: Uuid;

  @Order()
  @ManyToOne(() => RequestWorkflowSubmissionRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_workflow_submission_id' })
  request_workflow_submission: RequestWorkflowSubmissionRuleEntity;

  @Order()
  @Column()
  request_workflow_submission_action_id: Uuid;

  @Order()
  @ManyToOne(() => RequestWorkflowSubmissionActionEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'request_workflow_submission_action_id' })
  request_workflow_submission_action: RequestWorkflowSubmissionActionEntity;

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
