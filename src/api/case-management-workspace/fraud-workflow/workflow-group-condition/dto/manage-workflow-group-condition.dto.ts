import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { Uuid } from 'src/common/types/common.type';
import { ExecuteGroupAction } from 'src/constants/enums/case-management/fraud-workflow.enums';

export class ManageWorkflowGroupConditionDto {
  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  workflow_group_id: Uuid;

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
  @IsEnum(ExecuteGroupAction)
  execute_group_action: ExecuteGroupAction;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rules: CommonRuleConditionDto[];
}
