import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateUserUpdateCaseConfigDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_user_level_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_status_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  case_sub_status_id?: Uuid;
}
