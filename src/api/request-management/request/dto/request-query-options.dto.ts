import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { RequestTabFilter } from 'src/constants/enums/request-management/request.enum';

export class RequestQueryOptionsDto extends QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsEnum(RequestTabFilter)
  requestTabFilter: RequestTabFilter;
}
