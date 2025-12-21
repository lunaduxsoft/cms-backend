import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FormFieldRowDto {
  @IsNotEmpty()
  @IsString()
  formField_name: string;

  @IsOptional()
  rawValue?: any;
}

export class CaseFormSubmissionRowDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldRowDto)
  formFields: FormFieldRowDto[];

  @IsNotEmpty()
  rowNumber: number;
}
