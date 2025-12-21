import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { OnlyOnePresent } from '../validators/only-one-present.validator';
import { Type } from 'class-transformer';
import { SetCtaConfigDto } from './set-cta-config.dto';
import { UserLevelRole } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserLevelsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  sequence_order: number;

  @ApiProperty()
  @IsOptional()
  @IsEnum(UserLevelRole)
  @ValidateIf((data) => data.user_id === undefined)
  user_role: UserLevelRole;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  @ValidateIf((data) => data.user_role === undefined)
  user_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  isEnabled: boolean;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SetCtaConfigDto)
  set_cta_config: SetCtaConfigDto[];

  @OnlyOnePresent('user_role', 'user_id', {
    message: 'Only one of user_id or user_role should be provided.',
  })
  _mutualExclusiveCheck: any; // pratham // dummy property to attach the class-level validator
}
