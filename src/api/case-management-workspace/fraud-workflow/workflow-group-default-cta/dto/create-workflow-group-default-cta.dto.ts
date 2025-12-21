import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { GroupLevelDefaultCta } from 'src/constants/enums/case-management/fraud-workflow.enums';

export class CreateWorkflowGroupDefaultCtaDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_group_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(GroupLevelDefaultCta, { each: true })
  cta: GroupLevelDefaultCta[];
}
