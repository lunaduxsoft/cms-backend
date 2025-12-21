import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { TatApprovalStatus } from 'src/constants/enums/case-management/tat.enums';
import { TatExtensionRequestList } from './tat-extension-requests-list.dto';

export class TatExtensionApprovalsList {
  @Expose()
  id: Uuid;

  @Expose()
  status: TatApprovalStatus;

  @Expose()
  approver_remark: string;

  @Expose()
  @Type(() => Date)
  approved_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  approver_user?: MinimalUserDto;

  @Expose()
  @Type(() => TatExtensionRequestList)
  tat_extension_request: TatExtensionRequestList;
}
