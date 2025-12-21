import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { FormFetchDto } from 'src/api/form-utils/dto/form-fetch.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

class FormMappingDto {
  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty({ type: FormFetchDto })
  @Expose()
  @Type(() => FormFetchDto)
  form: FormFetchDto;
}

class FormTypeMappingDto {
  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto;

  @ApiProperty({ type: FormMappingDto })
  @Expose()
  @Type(() => FormMappingDto)
  form_mapping: FormMappingDto[];
}

class FormOutputDto {
  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty({ type: FormTypeMappingDto })
  @Expose()
  @Type(() => FormTypeMappingDto)
  form_type_mapping: FormTypeMappingDto[];
}

export class FormsFetchOutput {
  @ApiProperty({ type: FormOutputDto })
  @Expose()
  @Type(() => FormOutputDto)
  firstForm: FormOutputDto;

  @ApiProperty({ type: FormOutputDto })
  @Expose()
  @Type(() => FormOutputDto)
  remainingForms: FormOutputDto[];
}
