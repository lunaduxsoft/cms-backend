import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { FieldType } from 'src/constants/enums/form-fields.enum';

export class FormFieldBulkUploadRowDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['FormField'], { message: 'Master Name must be "FormField"' })
  master_name: string;

  @IsNotEmpty()
  @IsString()
  field_name: string;

  @IsNotEmpty()
  @IsString()
  label: string;

  @IsNotEmpty()
  @IsEnum(FieldType)
  type: FieldType;

  @IsNotEmpty()
  @IsBoolean()
  mandatory: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  view_access?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  edit_access?: string[];

  @IsOptional()
  @IsNumber()
  rowNumber?: number;

  @IsNotEmpty()
  @IsString()
  @IsIn(['CREATE', 'UPDATE', 'HIDE'], {
    message: 'action must be CREATE or UPDATE or HIDE',
  })
  action: 'CREATE' | 'UPDATE' | 'HIDE';
}
