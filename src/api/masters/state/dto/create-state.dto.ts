import { IsNotEmpty, IsEmpty, IsOptional, IsString } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateStateDto {
  @IsString()
  @IsNotEmpty()
  country_id: Uuid;

  @IsString()
  @IsNotEmpty()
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
}
