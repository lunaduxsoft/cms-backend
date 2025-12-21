import { Uuid } from 'src/common/types/common.type';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';

export class TatExtensionQueryParamsDto extends QueryParamOptionsDto {
  @IsOptional()
  @IsUUID('4')
  caseId: Uuid;

  @IsOptional()
  @IsIn(['all', 'reminders'])
  filter: string;
}
