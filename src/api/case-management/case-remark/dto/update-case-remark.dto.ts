import { IsBoolean, IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateCaseRemarkDto {
  @IsOptional()
  @IsNotEmpty()
  remark?: string;
}
