import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Min,
  IsEnum,
  IsArray,
  IsBoolean,
} from 'class-validator';
import {
  DEFAULT_CURRENT_PAGE,
  DEFAULT_PAGE_LIMIT,
  Order,
} from 'src/constants/app.constant';

export class QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  columns?: string[];

  @ApiProperty()
  @IsArray()
  @IsOptional()
  readonly relations?: string[] = [];

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => {
    return Number(value);
  })
  @IsInt()
  @Min(1)
  readonly limit: number;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => {
    return Number(value);
  })
  @IsInt()
  @Min(1)
  readonly page: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  readonly q?: string;

  @ApiProperty()
  @IsEnum(Order)
  @IsOptional()
  readonly order: Order;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => {
    return value === 'true' || value === true;
  })
  @IsBoolean()
  readonly all?: boolean;

  constructor() {
    this.limit = this.limit ?? DEFAULT_PAGE_LIMIT;
    this.page = this.page ?? DEFAULT_CURRENT_PAGE;
    this.order = this.order ?? Order.ASC;
    this.all = this.all ?? false;
  }

  get offset() {
    return (this.page - 1) * this.limit;
  }
}
