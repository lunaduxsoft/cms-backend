import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ActionType } from 'src/constants/enums/audit-trail.enums';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';

export class CreateRequestDocumentLogDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(RequestDocumentType)
  request_document_type: RequestDocumentType;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ActionType)
  action_type: ActionType;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  performed_by_user: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  filename: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  mimetype: string;
}
