import { IsOptional, IsString } from 'class-validator';

export class UrlPlaceholderDto {
  @IsOptional()
  @IsString()
  url?: string;
}