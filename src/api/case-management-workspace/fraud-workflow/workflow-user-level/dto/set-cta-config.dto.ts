import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsBoolean,
  IsNotEmpty,
} from 'class-validator';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';

export class SetCtaConfigDto {
  @ApiProperty()
  @Expose()
  @IsNotEmpty()
  @IsEnum(UserLevelCta)
  key: UserLevelCta;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  allow_user_selection?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  allow_multiple_group_selection?: boolean;

  @ApiProperty()
  @Expose()
  @IsOptional()
  @IsBoolean()
  allow_group_selection?: boolean;
}
