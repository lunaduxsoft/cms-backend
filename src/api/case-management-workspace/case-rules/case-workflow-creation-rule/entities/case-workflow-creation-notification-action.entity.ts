import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseWorkflowCreationRuleEntity } from './case-workflow-creation-rule.entity';
import { NotificationActionType } from 'src/constants/enums/system.enums';

import { CaseWorkflowCreationActionEntity } from './case-workflow-creation-action.entity';

@Entity('case_workflow_creation_notification_action')
export class CaseWorkflowCreationNotificationActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_creation_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowCreationRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_creation_id' })
  case_workflow_creation: CaseWorkflowCreationRuleEntity;

  @Order()
  @Column()
  case_workflow_creation_action_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowCreationActionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_creation_action_id' })
  case_workflow_creation_action: CaseWorkflowCreationActionEntity;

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
