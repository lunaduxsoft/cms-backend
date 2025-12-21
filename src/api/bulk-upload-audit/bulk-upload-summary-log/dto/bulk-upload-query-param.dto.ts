import { Uuid } from 'src/common/types/common.type';
import { IsEnum, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { ApiProperty } from '@nestjs/swagger';

export class BulkUploadQueryParamDto extends QueryParamOptionsDto {
  @ApiProperty({ enum: BulkUploadEntityType })
  @IsNotEmpty()
  @IsEnum(BulkUploadEntityType)
  entityType: BulkUploadEntityType;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  formId?: Uuid;
}
