import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { RolePermissionEntity } from './role-permission.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('role_permission_constraint')
export class RolePermissionConstraintEntity {
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column()
  constraint_type: string;

  @Column()
  value: string;

  @Column('uuid')
  role_permission_id: Uuid;

  @ManyToOne(
    () => RolePermissionEntity,
    (rolePermission) => rolePermission.rolePermissionConstraints,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'role_permission_id' })
  rolePermission: RolePermissionEntity;
}
