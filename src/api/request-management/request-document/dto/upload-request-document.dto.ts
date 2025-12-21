import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';

export class UploadRequestDocumentDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty({ enum: RequestDocumentType })
  @IsNotEmpty()
  @IsEnum(RequestDocumentType)
  request_document_type: RequestDocumentType;
}
