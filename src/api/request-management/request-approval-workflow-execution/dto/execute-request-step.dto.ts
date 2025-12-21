import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalLevelCta } from 'src/constants/enums/request-management/request.enum';

export class ExecuteRequestStepDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_step_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ApprovalLevelCta)
  cta_type: ApprovalLevelCta;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  remark: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID()
  forward_user_id: Uuid;
}
