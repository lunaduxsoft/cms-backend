import { IsNotEmpty, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';

export class GetCaseFormSubmissionsParamDto extends QueryParamOptionsDto {
  @IsNotEmpty()
  @IsUUID('4')
  caseFormMappingId: Uuid;
}
