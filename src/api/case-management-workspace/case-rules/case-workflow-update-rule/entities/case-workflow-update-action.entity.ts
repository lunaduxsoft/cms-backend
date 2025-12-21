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
import { CaseWorkflowUpdateRuleEntity } from './case-workflow-update-rule.entity';
import { CaseWorkflowUpdateNotificationActionEntity } from './case-workflow-update-notification-action.entity';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';

@Entity('case_workflow_update_action')
export class CaseWorkflowUpdateActionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_update_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUpdateRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_update_id' })
  case_workflow_creation: CaseWorkflowUpdateRuleEntity;

  @Order()
  @Column({ type: 'text' })
  action_type: CaseWorkflowActionType;

  @OneToMany(
    () => CaseWorkflowUpdateNotificationActionEntity,
    (action) => action.case_workflow_update_action,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_update_notification_action: CaseWorkflowUpdateNotificationActionEntity[];
}
