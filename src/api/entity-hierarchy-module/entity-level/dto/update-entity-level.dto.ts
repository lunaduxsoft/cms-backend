import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateEntityLevelDto {
  @IsOptional()
  @IsString()
  reference_id: string;

  @IsNotEmpty()
  @IsString()
  id: Uuid;

  @IsOptional()
  @IsString()
  name: string;

  @IsOptional()
  @IsBoolean()
  is_active: boolean;
}
