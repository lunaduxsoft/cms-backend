import { IsNotEmpty, IsNumber, IsPositive, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CommonReorderDto {
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @IsNotEmpty()
  @IsPositive()
  @IsNumber()
  sequence_order: number;
}
