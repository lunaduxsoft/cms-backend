import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty, IsOptional, IsDefined } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CheckUniqueValidateFieldDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  field_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsDefined()
  rawValue: any;
}
