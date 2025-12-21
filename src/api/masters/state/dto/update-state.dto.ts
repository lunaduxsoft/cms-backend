import {
  IsBoolean,
  IsNotEmpty,
  IsEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateStateDto {
  @IsString()
  @IsOptional()
  country_id: Uuid;

  @IsString()
  @IsOptional()
  name: string;

  @IsString()
  @IsOptional()
  state_code: string;

  @IsString()
  @IsEmpty()
  country_name: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsBoolean()
  @IsOptional()
  is_active: boolean;
}
