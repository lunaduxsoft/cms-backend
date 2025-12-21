import { Uuid } from 'src/common/types/common.type';
import { PermissionType } from 'src/constants/enums/permission.enums';

export class PermissionListDto {
  id: Uuid;
  type: PermissionType;
  name: string;
  description: string;
  key: string;
  is_dynamic: boolean;
}

export class ChildPermissionGroupDto {
  child: string;
  permissions: PermissionListDto[];
}

export class ParentPermissionGroupDto {
  parent: string;
  children: ChildPermissionGroupDto[];
}
