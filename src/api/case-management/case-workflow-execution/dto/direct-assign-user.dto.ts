import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class DirectAssignUserDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id?: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_step_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_user_level_id?: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  assign_to_user_id: Uuid;
}
