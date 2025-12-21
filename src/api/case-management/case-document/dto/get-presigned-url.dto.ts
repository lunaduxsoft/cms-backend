import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class GetPreSignedUploadURL {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsString()
  filename: string;
}
