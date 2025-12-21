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
  Unique,
} from 'typeorm';
import { RequestWorkflowSubmissionConditionEntity } from './request-workflow-submission-condition.entity';
import { RequestWorkflowSubmissionNotificationActionEntity } from './request-workflow-submission-notification-action.entity';

@Unique(['name', 'sequence_order'])
@Entity('request_workflow_submission_rule')
export class RequestWorkflowSubmissionRuleEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ type: 'int' })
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
    () => RequestWorkflowSubmissionConditionEntity,
    (rule) => rule.request_workflow_submission,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_submission_condition: RequestWorkflowSubmissionConditionEntity[];

  @OneToMany(
    () => RequestWorkflowSubmissionNotificationActionEntity,
    (action) => action.request_workflow_submission,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_submission_notification_action: RequestWorkflowSubmissionNotificationActionEntity[];
}
