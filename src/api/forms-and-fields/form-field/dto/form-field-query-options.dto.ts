import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { FieldType } from 'src/constants/enums/form-fields.enum';

export class FormFieldQueryOptionsDto extends QueryParamOptionsDto {
  @ApiProperty({ enum: FieldType })
  @IsOptional()
  @IsEnum(FieldType)
  fieldType: FieldType;
}
