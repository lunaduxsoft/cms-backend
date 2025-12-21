import {
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AssignPermissionsDto } from 'src/api/teams/permission/dto/assign-permissions.dto';

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @Type(() => AssignPermissionsDto)
  @ValidateNested({ each: true })
  @ArrayMinSize(1, {
    message: 'At least one permission is required',
  })
  permissions: AssignPermissionsDto[];
}
