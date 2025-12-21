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
import { CaseWorkflowCreationRuleEntity } from './case-workflow-creation-rule.entity';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';
import { CaseWorkflowCreationNotificationActionEntity } from './case-workflow-creation-notification-action.entity';

@Entity('case_workflow_creation_action')
export class CaseWorkflowCreationActionEntity {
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
  @Column({ type: 'text' })
  action_type: CaseWorkflowActionType;

  @OneToMany(
    () => CaseWorkflowCreationNotificationActionEntity,
    (action) => action.case_workflow_creation_action,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_creation_notification_action: CaseWorkflowCreationNotificationActionEntity[];
}
