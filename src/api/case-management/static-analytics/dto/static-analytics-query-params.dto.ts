import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';

export class StaticAnalyticsQueryOptionsDto extends QueryParamOptionsDto {
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  fromDate: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  toDate: Date;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  entityBreakdown: boolean;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  groupBreakdown: boolean;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  levelId: number;

  @IsOptional()
  @IsUUID()
  entityId: Uuid;
}
