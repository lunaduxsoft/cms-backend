import { IsBoolean, IsEmpty, IsString } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class SeedStateDto {
  @IsString()
  country_id?: Uuid;

  @IsString()
  @IsEmpty()
  name: string;

  @IsString()
  @IsEmpty()
  state_code: string;

  @IsString()
  @IsEmpty()
  country_name: string;
}
