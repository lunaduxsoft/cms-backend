import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { Uuid } from 'src/common/types/common.type';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { FieldPermissionType } from 'src/constants/enums/form-fields.enum';
import { FormFieldEntity } from '../../form-field/entites/form-field.entity';

@Entity('form_field_permission')
export class FormFieldPermissionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, (formField) => formField.permissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'form_field_id',
    referencedColumnName: 'id',
  })
  formField: FormFieldEntity;

  @Order()
  @ManyToOne(() => GroupEntity, (group) => group.permissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'group_id', referencedColumnName: 'id' })
  group: GroupEntity;

  @Order()
  @Column({ type: 'text' })
  permission: FieldPermissionType;
}
