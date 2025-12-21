import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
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
import { FormRulesConditionEntity } from './form-rules-condition.entity';
import { FormRulesFormTypeMapEntity } from './form-rules-form-type-map.entity';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

@Entity('form_rules')
export class FormRulesEntity extends BaseModel {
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
  @Column({ type: 'text', default: TriggerFilterType })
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

  @OneToMany(() => FormRulesConditionEntity, (condition) => condition.form_rule)
  form_rule_condition: FormRulesConditionEntity[];

  @OneToMany(() => FormRulesFormTypeMapEntity, (map) => map.form_rule)
  form_type_mapping: FormRulesFormTypeMapEntity[];
}
