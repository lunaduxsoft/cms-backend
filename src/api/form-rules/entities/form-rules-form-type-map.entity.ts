import { FormRulesEntity } from 'src/api/form-rules/entities/form-rules.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { FormRulesFormMapEntity } from './form-rules-form-map.entity';

@Entity('form_rules_form_type_map')
export class FormRulesFormTypeMapEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => FormRulesEntity, (rule) => rule.form_type_mapping, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'form_rule_id' })
  form_rule: FormRulesEntity;

  @Order()
  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @OneToMany(() => FormRulesFormMapEntity, (map) => map.form_type_mapping)
  form_mapping: FormRulesFormMapEntity[];
}
