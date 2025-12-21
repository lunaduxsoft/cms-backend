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
import { RequestWorkflowUpdateRuleEntity } from './request-workflow-update-rule.entity';
import { RequestWorkflowUpdateNotificationActionEntity } from './request-workflow-update-notification-action.entity';
import { RequestWorkflowActionType } from 'src/constants/enums/request-management/request-workflow.enums';

@Entity('request_workflow_update_action')
export class RequestWorkflowUpdateActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  request_workflow_update_id: Uuid;

  @Order()
  @ManyToOne(() => RequestWorkflowUpdateRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_workflow_update_id' })
  request_workflow_creation: RequestWorkflowUpdateRuleEntity;

  @Order()
  @Column({ type: 'text' })
  action_type: RequestWorkflowActionType;

  @OneToMany(
    () => RequestWorkflowUpdateNotificationActionEntity,
    (action) => action.request_workflow_update_action,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_update_notification_action: RequestWorkflowUpdateNotificationActionEntity[];
}
