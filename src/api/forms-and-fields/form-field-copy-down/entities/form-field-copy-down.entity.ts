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
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { CopyDownRulesDto } from '../dto/copy-down-rules.dto';
import { Uuid } from 'src/common/types/common.type';
import { Expose } from 'class-transformer';
import { StopType } from 'src/constants/enums/form-fields.enum';

@Unique(['copy_from_form', 'copy_to_field_id'])
@Unique(['copy_to_form', 'copy_to_field_id'])
@Entity('form_field_copy_down')
export class FormFieldCopyDownEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  copy_from_form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'copy_from_form_id' })
  copy_from_form: FormEntity;

  @Order()
  @Column()
  copy_from_field_id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'copy_from_field_id' })
  copy_from_field: FormFieldEntity;

  @Order()
  @Column({ nullable: true })
  copy_to_form_type_id?: Uuid;

  @Order()
  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'copy_to_form_type_id' })
  copy_to_form_type?: FormTypeEntity;

  @Order()
  @Column({ nullable: true })
  copy_to_form_id?: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'copy_to_form_id' })
  copy_to_form?: FormEntity;

  @Order()
  @Column()
  copy_to_field_id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'copy_to_field_id' })
  copy_to_field: FormFieldEntity;

  @Order()
  @Column({ default: false })
  is_roll_over: boolean;

  @Order()
  @Column('jsonb')
  rules: CopyDownRulesDto;

  @Expose() //dont touch this, only for ts error resolving - by pratham
  copy_down_value?: any;

  @Column({ type: 'jsonb', nullable: true })
  value?: any;

  @Order()
  @Column({ type: 'text', nullable: true })
  stop_type: StopType;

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
