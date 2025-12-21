import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';

export class StaticAnalyticsQueryOptionsDto extends QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  fromDate: Date;

  @ApiProperty()
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  toDate: Date;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  userId: Uuid;
}
