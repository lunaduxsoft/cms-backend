import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';

export class GetCaseSubFormSubmissionsParamDto extends QueryParamOptionsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  caseId: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  formId: Uuid;
}
