import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class FieldDropDownOptionsBulkUploadRowDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @IsIn(['Field'], { message: 'Master Name must be "Field"' })
  master_name: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  field_name: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  option: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  old_option: string;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  rowNumber?: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @IsIn(['CREATE', 'UPDATE'], {
    message: 'action_type must be CREATE or UPDATE',
  })
  action: 'CREATE' | 'UPDATE';
}
