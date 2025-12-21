import { Uuid } from 'src/common/types/common.type';
import { IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';

export class NoticeSubmissionsParamDto extends QueryParamOptionsDto {
  @IsNotEmpty()
  @IsUUID('4')
  formId: Uuid;

  @IsOptional()
  @IsUUID('4')
  caseId: Uuid;
}
