import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ApiProperty } from '@nestjs/swagger';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';

export class SubmitTaskDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  task_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  formFields: CreateFormFieldSubmissionDto[];
}
