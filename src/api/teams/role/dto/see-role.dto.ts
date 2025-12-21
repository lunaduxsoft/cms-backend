import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class SeedRoleDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  //   @IsNotEmpty({ each: true })
  //   @IsArray()
  //   @ValidateNested({ each: true })
  //   @Type(() => AssignPermissionsDto)
  //   @ArrayMinSize(1, {
  //     message: 'At least one permission is required',
  //   })
  //   permissions: AssignPermissionsDto[];
}
