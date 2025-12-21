import { Expose } from 'class-transformer';
import { ConstraintType } from 'src/constants/enums/permission.enums';

export class RolePermissionConstraintDto {
  @Expose()
  constraint_type: ConstraintType;

  @Expose()
  value: string;
}
