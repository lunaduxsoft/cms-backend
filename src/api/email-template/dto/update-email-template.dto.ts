import {
  IsBoolean,
  IsOptional,
  IsString,
  IsEnum,
  IsArray,
  MaxLength,
} from 'class-validator';
import { EmailTemplateType } from 'src/constants/enums/system.enums';

export class UpdateEmailTemplateDto {
  @IsOptional()
  @IsEnum(EmailTemplateType)
  template_type?: EmailTemplateType;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  placeholders?: string[];

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
