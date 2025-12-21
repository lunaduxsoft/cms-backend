import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateGroupDto {
  @IsOptional()
  @IsUUID('4')
  group_head_id?: Uuid;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  description?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsString()
  reference_id?: string;
}
