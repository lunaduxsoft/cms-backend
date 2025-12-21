import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class EntityHierarchyRowDto {
  [key: string]: string;
}

export class FormFieldRowDto {
  @IsNotEmpty()
  @IsString()
  formField_name: string;

  @IsOptional()
  rawValue?: any;
}

export class CaseBulkUploadRowDto {
  @IsNotEmpty()
  rowNumber: number;

  @IsNotEmpty()
  @IsString()
  productType: string;

  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => EntityHierarchyRowDto)
  entityHierarchy: EntityHierarchyRowDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormFieldRowDto)
  formFields: FormFieldRowDto[];
}
