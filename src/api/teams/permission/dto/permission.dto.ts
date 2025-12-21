import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import {
  ChildModuleType,
  ParentModuleType,
  PermissionKey,
  PermissionType,
} from 'src/constants/enums/permission.enums';

export class PermissionDto {
  @Expose()
  id: Uuid;

  @Expose()
  parent: ParentModuleType;

  @Expose()
  child: ChildModuleType;

  @Expose()
  type: PermissionType;

  @Expose()
  key: PermissionKey;

  @Expose()
  is_dynamic: boolean;
}
