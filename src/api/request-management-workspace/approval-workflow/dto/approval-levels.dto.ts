import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';
import { OnlyOnePresent } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/validators/only-one-present.validator';
import { Uuid } from 'src/common/types/common.type';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

export class ApprovalLevelsDto {
  @ApiProperty()
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  sequence_order: number;

  @ApiProperty({ enum: ApproverType })
  @Expose()
  @IsNotEmpty()
  @IsEnum(ApproverType)
  approver_type: ApproverType;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsUUID('4')
  assigned_user_id?: Uuid;

  @ApiProperty()
  @Expose()
  @ValidateIf((o) => o.approver_type === ApproverType.REPORTING_MANAGER)
  @IsNumber()
  @IsPositive()
  submit_to_level_count?: number;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsString()
  note?: string;

  @OnlyOnePresent('assigned_user_id', 'submit_to_level_count', {
    message:
      'Only one of assigned_user_id or submit_to_level_count should be provided.',
  })
  _mutualExclusiveCheck: any;
}
