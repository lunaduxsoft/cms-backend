import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateCaseNoticeDto {
  @IsOptional()
  @IsString()
  reference_id: string;

  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  notice_type_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  notice_channel_id: Uuid;

  @IsOptional()
  @IsString()
  remarks: string;

  @IsNotEmpty()
  @IsDate()
  @Type(() => Date)
  issued_at: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  due_date: Date;
}

export class CaseNoticeWithDocumentsDto extends CreateCaseNoticeDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    isArray: true,
    required: false,
  })
  documents: any;
}
