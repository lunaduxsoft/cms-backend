import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { FormEntity } from '../../form/entities/form.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('page')
@Unique(['name', 'sequence_order', 'form'])
export class PageEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, (form) => form.pages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id', referencedColumnName: 'id' })
  form: FormEntity;

  @Order()
  @Column({ nullable: true, default: 'DEFAULT' })
  name: string;

  @Order()
  @Column({ nullable: true })
  description?: string;

  @Order()
  @Column({ type: 'int', default: 1 })
  sequence_order: number;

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

  @Order()
  @OneToMany(() => FormFieldEntity, (formField) => formField.page)
  formFields: FormFieldEntity[];
}
