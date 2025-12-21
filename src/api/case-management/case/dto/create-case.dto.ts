import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { CreateCaseCreationFormSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-submission/create-case-creation-form-submission.dto';
import { EntityHierarchyDto } from 'src/common/dto/entity-hierarchy-dto';
import { Uuid } from 'src/common/types/common.type';
class FormsDto {
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}

export class RemainingFormsDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormsDto)
  forms: FormsDto[];
}
export class CreateCaseDto {
  @IsNotEmpty()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  is_quick_add: boolean;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EntityHierarchyDto)
  entity_hierarchy: EntityHierarchyDto[];

  @IsNotEmpty()
  @IsUUID('4')
  product_type_id: Uuid;

  @IsNotEmpty()
  @Type(() => CreateCaseCreationFormSubmissionDto)
  @ValidateNested({ each: true })
  form_data: CreateCaseCreationFormSubmissionDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RemainingFormsDto)
  remaining_forms: RemainingFormsDto[];

  @IsOptional()
  @IsString()
  reference_id?: string;
}
