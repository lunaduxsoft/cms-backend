import { Type } from 'class-transformer';
import { IsDate, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class EvaluateTatDueDateDto {
  @IsNotEmpty()
  @IsUUID('4')
  sub_status_id: Uuid;

  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  case_tat_action_date: Date;
}
