import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsUUID,
} from 'class-validator';

export class CaseDownloadDto {
  @ApiProperty()
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('all', { each: true })
  formMappingIds: string[];

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  includeInvestigation: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  includeInternalFormField: boolean;
}
