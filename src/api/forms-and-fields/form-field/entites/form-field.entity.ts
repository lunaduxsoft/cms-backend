import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { PageEntity } from '../../page/entities/page.entity';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldPermissionEntity } from '../../form-field-permission/entities/form-field-permission.entity';
import { ValidationRulesDto } from '../dto/validation-rules.dto';
import { FieldEntity } from 'src/api/forms-and-fields/fields/entites/field.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { FormFieldDependencyEntity } from 'src/api/forms-and-fields/form-field-dependency/entities/form-field-dependency.entity';
import { FormFieldCopyDownEntity } from 'src/api/forms-and-fields/form-field-copy-down/entities/form-field-copy-down.entity';
import { SubFormConfigurationDto } from '../dto/subform-configuration.dto';
import { FormFieldType } from 'src/constants/enums/form-fields.enum';

@Entity('form_field')
// @Unique(['name', 'page'])
// @Unique(['sequence_order', 'page'])
export class FormFieldEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => PageEntity, (page) => page.formFields, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'page_id', referencedColumnName: 'id' })
  page?: PageEntity;

  @Order()
  @ManyToOne(() => FieldEntity)
  @JoinColumn({ name: 'field_id', referencedColumnName: 'id' })
  field: FieldEntity;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text', nullable: true })
  form_field_type: FormFieldType;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  sub_form_id: Uuid;

  @Order()
  @Column({ nullable: true })
  tooltip: string;

  @Order()
  @Column({ default: false })
  isQuickAddEnabled: boolean;

  @Order()
  @Column({ nullable: true })
  default_value: string;

  @Order()
  @Column('jsonb', { nullable: true })
  validation_rules?: ValidationRulesDto;

  @Order()
  @Column('jsonb', { nullable: true })
  subform_configuration?: SubFormConfigurationDto;

  @Order()
  @Column({ type: 'boolean', default: false })
  is_internal_form_field: boolean;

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
    () => FormFieldPermissionEntity,
    (permission) => permission.formField,
  )
  permissions: FormFieldPermissionEntity[];

  @OneToMany(
    () => FormFieldDependencyEntity,
    (formFieldDependency) => formFieldDependency.dependent_field,
  )
  form_field_dependency: FormFieldDependencyEntity[];

  @OneToMany(
    () => FormFieldCopyDownEntity,
    (formFieldCopyDown) => formFieldCopyDown.copy_to_field,
  )
  form_field_copy_down_to: FormFieldCopyDownEntity[];

  @OneToMany(
    () => FormFieldCopyDownEntity,
    (formFieldCopyDown) => formFieldCopyDown.copy_from_field,
  )
  form_field_copy_down_from: FormFieldCopyDownEntity[];
}
