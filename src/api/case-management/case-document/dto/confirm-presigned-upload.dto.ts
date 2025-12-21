import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class ConfirmPresignedUploadDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  case_group_level_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  case_group_document_id: Uuid;

  @IsNotEmpty()
  @IsString()
  key: string;

  @IsNotEmpty()
  @IsString()
  filename: string;

  @IsNotEmpty()
  @IsString()
  size: number;

  @IsNotEmpty()
  @IsString()
  mimetype: string;
}
