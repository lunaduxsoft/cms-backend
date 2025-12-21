import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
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
import { CaseWorkflowTimeTriggerConditionEntity } from './case-workflow-time-trigger-condition.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { CaseWorkflowTimeTriggerNotificationActionEntity } from './case-workflow-time-trigger-notification-action.entity';
import {
  OffsetDirectionType,
  TatType,
} from 'src/constants/enums/case-management/tat.enums';

@Entity('case_workflow_time_trigger_rule')
export class CaseWorkflowTimeTriggerRuleEntity extends BaseModel {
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
  @Column({ type: 'text', default: TatType.USER_TAT })
  tat_type: TatType;

  @Order()
  @Column({ type: 'text', nullable: true })
  tat_offset_direction: OffsetDirectionType;

  @Order()
  @Column({ type: 'int', nullable: true })
  tat_offset_days: number;

  @Order()
  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_type_id?: Uuid;

  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_type_id',
    referencedColumnName: 'id',
  })
  form_type?: FormTypeEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_id?: Uuid;

  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_id',
    referencedColumnName: 'id',
  })
  form?: FormEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_field_id?: Uuid;

  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_field_id',
    referencedColumnName: 'id',
  })
  form_field?: FormFieldEntity;

  @Order()
  @Column({ type: 'int', nullable: true })
  form_field_offset_days: number;

  @Order()
  @Column({ type: 'text', nullable: true })
  form_field_offset_direction: OffsetDirectionType;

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
    () => CaseWorkflowTimeTriggerConditionEntity,
    (rule) => rule.case_workflow_time_trigger,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_time_trigger_condition: CaseWorkflowTimeTriggerConditionEntity[];

  @OneToMany(
    () => CaseWorkflowTimeTriggerNotificationActionEntity,
    (action) => action.case_workflow_time_trigger,
    {
      onDelete: 'CASCADE',
    },
  )
  case_workflow_time_trigger_notification_action: CaseWorkflowTimeTriggerNotificationActionEntity[];
}
