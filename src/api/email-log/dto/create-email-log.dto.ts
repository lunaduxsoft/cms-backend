import {
  IsNotEmpty,
  IsString,
  IsEnum,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { EmailStatus } from 'src/constants/enums/system.enums';

export class CreateEmailLogDto {
  @IsNotEmpty()
  @IsString()
  recipient_email: string;

  @IsNotEmpty()
  @IsString()
  subject: string;

  @IsNotEmpty()
  @IsString()
  body: string;

  @IsNotEmpty()
  @IsEnum(EmailStatus)
  status: EmailStatus;

  // @IsOptional()
  // @IsUUID()
  // user_id: Uuid;

  @IsOptional()
  @IsString()
  error_message?: string;
}
