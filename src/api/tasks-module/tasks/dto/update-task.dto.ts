import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator/types/decorator/decorators';
import { UpdateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/update-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';

export class UpdateTaskDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  task_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateFormFieldSubmissionDto)
  formFields: UpdateFormFieldSubmissionDto[];
}
