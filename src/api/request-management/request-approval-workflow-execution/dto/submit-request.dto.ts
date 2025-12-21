import { ApiProperty } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalLevelCta } from 'src/constants/enums/request-management/request.enum';

export class SubmitRequestDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty({
    enum: [ApprovalLevelCta.SUBMIT],
    example: ApprovalLevelCta.SUBMIT,
  })
  @IsNotEmpty()
  @Equals(ApprovalLevelCta.SUBMIT)
  cta_type: ApprovalLevelCta;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  remark?: string;
}
