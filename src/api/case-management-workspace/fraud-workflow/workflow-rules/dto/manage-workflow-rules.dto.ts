import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowTriggerEvent } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { ApiProperty } from '@nestjs/swagger';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';

export class ManageWorkflowRulesDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(WorkflowTriggerEvent)
  trigger_event: WorkflowTriggerEvent;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  criteria_pattern: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  isUpdate: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rules: CommonRuleConditionDto[];
}
