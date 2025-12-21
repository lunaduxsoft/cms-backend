import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateEntityDto {
  @IsOptional()
  @IsString()
  reference_id: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsNumber()
  level_hierarchy_id: number;
}
