import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsArray,
  IsOptional,
  MaxLength,
} from 'class-validator';
import { EmailTemplateType } from 'src/constants/enums/system.enums';

export class CreateEmailTemplateDto {
  @IsNotEmpty()
  @IsEnum(EmailTemplateType)
  template_type: EmailTemplateType;

  @IsNotEmpty()
  @IsString()
  subject: string;

  @IsNotEmpty()
  @IsString()
  body: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  placeholders?: string[];
}
