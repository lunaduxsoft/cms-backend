import { Order } from 'src/infra/database/decorators/order.decorator';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { RolePermissionEntity } from './role-permission.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  ChildModuleType,
  ParentModuleType,
  PermissionKey,
  PermissionType,
} from 'src/constants/enums/permission.enums';

@Entity('permission')
export class PermissionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'text' })
  parent: ParentModuleType;

  @Order()
  @Column({ type: 'text' })
  child: ChildModuleType;

  @Order()
  @Column({ type: 'text' })
  type: PermissionType;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column()
  description: string;

  @Order()
  @Column({ type: 'text' })
  key: PermissionKey;

  @Order()
  @Column({ default: false })
  is_dynamic: boolean;

  // @Order()
  // @Column({ default: 'FRAUD_SENTINEL' })
  // application: string;

  @OneToMany(
    () => RolePermissionEntity,
    (rolePermission) => rolePermission.permission,
  )
  rolePermissions: RolePermissionEntity[];
}
