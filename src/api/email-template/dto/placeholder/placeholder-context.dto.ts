import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';  
import { UrlPlaceholderDto } from './url-placeholder.dto';
export class PlaceholderContextDto {
  @IsOptional()
  @IsString()
  app_url?: string;

  @IsOptional()
  @IsString()
  client_name?: string;
  
  @IsOptional()
  @IsString()
  client_logo?: string;

  @IsOptional()
  @IsString()
  recipient_name?: string;

  @IsNotEmpty()
  @IsString()
  recipient_email: string;

  @IsOptional()
  @IsArray()
  placeholder_context?: ( UrlPlaceholderDto )[];
}