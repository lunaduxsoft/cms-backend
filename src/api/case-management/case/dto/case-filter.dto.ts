import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';
import { RulesOperator } from 'src/constants/enums/rule-conditions.enums';
import { FilterType } from 'src/constants/enums/system.enums';

class IndividualCaseFilterDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  column: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one value is required',
  })
  @IsNotEmpty({ each: true })
  @IsString({ each: true })
  value: string[];

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(FilterType)
  filter_type: FilterType;
}

export class IndividualCaseFilterGroupDto {
  @ApiProperty()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => IndividualCaseFilterDto)
  filters: IndividualCaseFilterDto[];
}

export class CaseFilterDto {
  @ApiProperty()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => IndividualCaseFilterGroupDto)
  filterGroups: IndividualCaseFilterGroupDto[];
}
