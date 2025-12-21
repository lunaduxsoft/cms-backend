import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdatePageDto {
  @IsOptional()
  @IsUUID('4')
  id?: Uuid;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  sequence_order?: number;
}
