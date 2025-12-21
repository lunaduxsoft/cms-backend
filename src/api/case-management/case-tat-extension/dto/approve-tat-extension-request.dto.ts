import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { TatApprovalStatus } from 'src/constants/enums/case-management/tat.enums';

export class ApproveTatExtensionRequestDto {
  @IsNotEmpty()
  @IsEnum(TatApprovalStatus)
  status: TatApprovalStatus;

  @IsNotEmpty()
  @IsString()
  approver_remark: string;
}
