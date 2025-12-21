import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

//pratham
export class CreateCaseMultipartDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  is_quick_add: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  entity_hierarchy: string; // JSON string

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  product_type_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  form_data: string; // JSON string

  @ApiProperty()
  @IsOptional()
  @IsString()
  remaining_forms?: string; // JSON string

  @ApiProperty()
  @IsOptional()
  attachments?: any;

  @ApiProperty()
  @IsOptional()
  @IsString()
  reference_id?: string;
}
