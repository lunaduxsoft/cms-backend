import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateEntityLevelDto {
  @IsOptional()
  @IsString()
  reference_id: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsNumber()
  level_hierarchy: number;

  @IsOptional()
  @IsBoolean()
  is_active: boolean;
}
