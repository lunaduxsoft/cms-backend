import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { FormFieldPermissionEntity } from 'src/api/forms-and-fields/form-field-permission/entities/form-field-permission.entity';
import { WorkflowGroupLevelEntity } from 'src/api/case-management-workspace/fraud-workflow/workflow-group-level/entities/workflow-group-level.entity';

@Entity('group')
export class GroupEntity extends BaseModel {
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
  @Column({ nullable: true })
  reference_id: string;

  @Order()
  @Column({ type: 'uuid' })
  group_head_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'group_head_id', referencedColumnName: 'id' })
  group_head?: UserEntity;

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

  @Order()
  @OneToMany(
    () => FormFieldPermissionEntity,
    (permission) => permission.group,
    { onDelete: 'CASCADE' },
  )
  permissions: FormFieldPermissionEntity[];

  @ManyToMany(() => UserEntity, (user: UserEntity) => user.groups)
  users: UserEntity[];

  @Order()
  @OneToMany(
    () => WorkflowGroupLevelEntity,
    (workflow_groups) => workflow_groups.group,
    { onDelete: 'CASCADE' },
  )
  workflow_groups: WorkflowGroupLevelEntity[];
}
