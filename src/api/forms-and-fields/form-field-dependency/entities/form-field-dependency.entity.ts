import { Uuid } from 'src/common/types/common.type';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  Entity,
  Unique,
} from 'typeorm';
import { FormFieldEntity } from '../../form-field/entites/form-field.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';

@Unique(['form', 'dependent_field_id'])
@Entity('form_field_dependency')
export class FormFieldDependencyEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Order()
  @Column()
  control_field_id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'control_field_id' })
  control_field: FormFieldEntity;

  @Order()
  @Column()
  dependent_field_id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dependent_field_id' })
  dependent_field: FormFieldEntity;

  // @Order()
  // @Column()
  // action: string;

  @Order()
  @Column()
  trigger_operator: string;

  @Order()
  @Column({ type: 'text', array: true })
  trigger_value: string[];

  @Order()
  @Column()
  is_mandatory: boolean;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  set_value?: any; // Optional for SET_VALUE, UPDATE_OPTIONS

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updated: UserEntity;
}
