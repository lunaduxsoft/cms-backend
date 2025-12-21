import { IsNotEmpty, IsUUID, IsArray } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApiProperty } from '@nestjs/swagger';
import { CreateUserUpdateCaseConfigDto } from './create-user-update-case-config.dto';
import { UpdateUserUpdateCaseConfigDto } from './update-user-update-case-config.dto';

export class ManageUserUpdateCaseConfigDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_group_id: Uuid;

  @ApiProperty({ type: CreateUserUpdateCaseConfigDto })
  @ApiProperty({ type: UpdateUserUpdateCaseConfigDto })
  @IsNotEmpty()
  user_update_case_config:
    | CreateUserUpdateCaseConfigDto
    | UpdateUserUpdateCaseConfigDto;
}
