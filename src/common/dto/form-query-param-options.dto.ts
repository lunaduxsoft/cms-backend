import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { ProductKey } from 'src/constants/enums/system.enums';
import { QueryParamOptionsDto } from './pagination-param/query-param-options.dto';
import { FormType } from 'src/constants/enums/form-fields.enum';

export class FormQueryParamOptions extends QueryParamOptionsDto {
  @ApiProperty()
  @IsOptional()
  @IsEnum(ProductKey)
  productKey: ProductKey;

  @ApiProperty()
  @IsOptional()
  @IsEnum(FormType)
  formType: FormType;
}
