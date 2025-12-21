import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  ChildModuleType,
  ParentModuleType,
  PermissionKey,
  PermissionType,
} from 'src/constants/enums/permission.enums';

export class SeedPermissionDto {
  @IsNotEmpty()
  @IsEnum(ParentModuleType)
  parent: ParentModuleType;

  @IsNotEmpty()
  @IsEnum(ChildModuleType)
  child: ChildModuleType;

  @IsNotEmpty()
  @IsEnum(PermissionType)
  type: PermissionType;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsEnum(PermissionKey)
  key: PermissionKey;

  @IsOptional()
  @IsBoolean()
  is_dynamic: boolean;
}
