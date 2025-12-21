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
} from 'typeorm';
import { RequestWorkflowUpdateConditionEntity } from './request-workflow-update-condition.entity';
import { RequestWorkflowUpdateNotificationActionEntity } from './request-workflow-update-notification-action.entity';

@Entity('request_workflow_update_rule')
export class RequestWorkflowUpdateRuleEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ type: 'int', unique: true, nullable: true })
  sequence_order: number;

  @Order()
  @Column({ type: 'text' })
  trigger_filter: TriggerFilterType;

  // @Order()
  // @Column({ type: 'text', nullable: true })
  // rule_trigger: RuleTriggerType;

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
    () => RequestWorkflowUpdateConditionEntity,
    (rule) => rule.request_workflow_update,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_update_condition: RequestWorkflowUpdateConditionEntity[];

  @OneToMany(
    () => RequestWorkflowUpdateNotificationActionEntity,
    (action) => action.request_workflow_update,
    {
      onDelete: 'CASCADE',
    },
  )
  request_workflow_update_notification_action: RequestWorkflowUpdateNotificationActionEntity[];
}
