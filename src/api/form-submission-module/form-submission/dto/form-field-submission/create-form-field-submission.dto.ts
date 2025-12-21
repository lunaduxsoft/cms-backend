import {
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateFormFieldSubmissionDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_field_id: Uuid;

  @ValidateIf((o) => !o.filenames || o.filenames.length === 0)
  @IsDefined()
  @IsNotEmpty()
  rawValue: any;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  filenames?: string[];
}
