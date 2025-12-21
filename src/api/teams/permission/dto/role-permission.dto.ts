import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { PermissionDto } from './permission.dto';
import { RolePermissionConstraintDto } from './role-permission-constraint.dto';

export class RolePermissionDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => PermissionDto)
  permission: PermissionDto;

  @Expose()
  @Type(() => RolePermissionConstraintDto)
  rolePermissionConstraints: RolePermissionConstraintDto;
}
