import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { SetCtaConfigDto } from './set-cta-config.dto';
import {
  UserLevelAssignedActor,
  UserLevelCta,
  UserLevelRole,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { ApiProperty } from '@nestjs/swagger';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

export class WorkflowUserLevelDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  isEnabled: boolean;

  @ApiProperty()
  @Expose()
  assigned_actor: UserLevelAssignedActor;

  @ApiProperty()
  @Expose()
  assigned_role: UserLevelRole;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  set_cta: UserLevelCta[];

  @ApiProperty()
  @Expose()
  @Type(() => SetCtaConfigDto)
  set_cta_config: SetCtaConfigDto[];

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  workflow_user_update_case_config: MinimalObjectDto[];

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
