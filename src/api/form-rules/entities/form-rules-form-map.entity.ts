import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { FormRulesFormTypeMapEntity } from './form-rules-form-type-map.entity';

@Entity('form_rules_form_map')
export class FormRulesFormMapEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(
    () => FormRulesFormTypeMapEntity,
    (formType) => formType.form_mapping,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'form_type_map_id' })
  form_type_mapping: FormRulesFormTypeMapEntity;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;
}
