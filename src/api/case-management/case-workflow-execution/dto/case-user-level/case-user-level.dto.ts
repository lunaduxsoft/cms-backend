import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { CaseGroupLevelSnapshotDto } from '../../../case-workflow-manager/dto/fraud-workflow-snapshot.dto';
import { UserLevelRole } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { ApiProperty } from '@nestjs/swagger';
import { CaseUserUpdateCaseConfigSnapshotDto } from '../case-user-update-case-config.dto';

export class CaseUserLevelDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  case_group_level_id: Uuid;

  @ApiProperty()
  @Expose()
  assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  assigned_role?: UserLevelRole;

  @ApiProperty()
  @Expose()
  @Type(() => CaseGroupLevelSnapshotDto)
  case_group_level?: CaseGroupLevelSnapshotDto;

  @ApiProperty()
  @Expose()
  @Type(() => CaseUserUpdateCaseConfigSnapshotDto)
  case_user_update_case_config?: CaseUserUpdateCaseConfigSnapshotDto;
}
