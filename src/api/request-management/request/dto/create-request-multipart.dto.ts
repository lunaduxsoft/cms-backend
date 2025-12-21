import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateRequestMultipartDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  formData: string; // JSON string

  @ApiProperty()
  @IsOptional()
  attachments?: any;

  @ApiProperty()
  @IsOptional()
  @IsString()
  reference_id?: string;
}
