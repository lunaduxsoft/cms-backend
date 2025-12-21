import { IsArray, IsOptional, IsString } from 'class-validator';

export class FetchptionsDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  columns?: string[];

  @IsArray()
  @IsOptional()
  readonly relations?: string[] = [];
}
