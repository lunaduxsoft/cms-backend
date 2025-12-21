import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RolePermissionDto } from 'src/api/teams/permission/dto/role-permission.dto';

export class RoleDto {
  @Expose()
  reference_id?: string;

  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  permissions: string[];

  @Expose()
  is_active: boolean;

  @Expose()
  @Type(() => RolePermissionDto)
  rolePermissions: RolePermissionDto;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
