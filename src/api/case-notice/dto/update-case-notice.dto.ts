import { Type } from 'class-transformer';
import {
  IsDate,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateCaseNoticeDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsOptional()
  @IsUUID('4')
  notice_type_id: Uuid;

  @IsOptional()
  @IsUUID('4')
  notice_channel_id: Uuid;

  @IsOptional()
  @IsString()
  remarks: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  issued_at: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  due_date: Date;

  documents?: Express.Multer.File[];
}
