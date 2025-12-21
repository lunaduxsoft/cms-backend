import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CaseTabFilter } from 'src/constants/enums/case-management/fraud-case.enums';

export class CaseQueryOptionsDto extends QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsEnum(CaseTabFilter)
  caseTabFilter: CaseTabFilter;
}
