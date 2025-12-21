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
import { RequestWorkflowSubmissionRuleEntity } from './request-workflow-submission-rule.entity';
import { RequestWorkflowSubmissionNotificationActionEntity } from './request-workflow-submission-notification-action.entity';

@Entity('request_workflow_submission_action')
export class RequestWorkflowSubmissionActionEntity {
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
  @Column({ type: 'text' })
  action_type: CaseWorkflowActionType;

  @OneToMany(
    () => RequestWorkflowSubmissionNotificationActionEntity,
    (action) => action.request_workflow_submission_action,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_submission_notification_action: RequestWorkflowSubmissionNotificationActionEntity[];
}
