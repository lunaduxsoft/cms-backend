import { Uuid } from 'aws-sdk/clients/groundstation';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { EntityHierarchyDto } from 'src/common/dto/entity-hierarchy-dto';

export class TransformedCaseRowDto {
  @IsNotEmpty()
  @IsUUID('4')
  mappedProductType: Uuid;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EntityHierarchyDto)
  mappedEntities: EntityHierarchyDto[];

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  mappedFormFields: CreateFormFieldSubmissionDto[];
}
