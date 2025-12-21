import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { TatType } from 'src/constants/enums/case-management/tat.enums';
import { TatExtensionApprovalsList } from './tat-extension-approvals-list.dto';

class CaseDto {
  @Expose()
  case_id: string;
}

export class TatExtensionRequestList {
  @Expose()
  id: Uuid;

  @Expose()
  tat_type: TatType;

  @Expose()
  tat_extension_days: number;

  @Expose()
  requester_remark: string;

  @Expose()
  @Type(() => Date)
  requested_at: Date;

  @Expose()
  is_approver: Boolean;

  @Expose()
  @Type(() => CaseDto)
  case: CaseDto;

  @Expose()
  @Type(() => MinimalUserDto)
  requested_from_user: MinimalUserDto;

  @Expose()
  @Type(() => TatExtensionApprovalsList)
  tat_extension_approval?: TatExtensionApprovalsList;
}
