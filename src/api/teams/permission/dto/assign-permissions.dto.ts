import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ConstraintType } from 'src/constants/enums/permission.enums';

class ConstraintDto {
  @IsNotEmpty()
  @IsEnum(ConstraintType)
  constraint_type: ConstraintType;

  @IsNotEmpty({ each: true })
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one constriant value is required',
  })
  @IsUUID('4', { each: true })
  values: Uuid[];
}

export class AssignPermissionsDto {
  @IsNotEmpty()
  @IsUUID('4')
  permission_id: Uuid;

  @IsOptional()
  @Type(() => ConstraintDto)
  @ValidateNested({ each: true })
  constraints: ConstraintDto;
}
