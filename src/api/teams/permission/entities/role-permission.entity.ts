import { Uuid } from 'src/common/types/common.type';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PermissionEntity } from '../../permission/entities/permission.entity';
import { RolePermissionConstraintEntity } from '../../permission/entities/role-permission-constraint.entity';
import { RoleEntity } from 'src/api/teams/role/entities/role.entity';

@Entity({ name: 'role_permissions' })
@Index(['role_id', 'permission_id'], { unique: true })
export class RolePermissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column('uuid')
  role_id: string;

  @ManyToOne(() => RoleEntity, (role) => role.rolePermissions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @Column('uuid')
  permission_id: Uuid;

  @ManyToOne(
    () => PermissionEntity,
    (permission) => permission.rolePermissions,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'permission_id' })
  permission: PermissionEntity;

  @OneToMany(
    () => RolePermissionConstraintEntity,
    (rpr) => rpr.rolePermission,
    {
      cascade: true,
    },
  )
  rolePermissionConstraints: RolePermissionConstraintEntity[];
}
