import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AssignPermissionsDto } from 'src/api/teams/permission/dto/assign-permissions.dto';

export class CreateRoleDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty({ each: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssignPermissionsDto)
  @ArrayMinSize(1, {
    message: 'At least one permission is required',
  })
  permissions: AssignPermissionsDto[];
}
