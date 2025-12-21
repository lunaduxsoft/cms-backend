import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateCaseRemarkDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsString()
  remark: string;
}
