import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateSubFormSectionDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
