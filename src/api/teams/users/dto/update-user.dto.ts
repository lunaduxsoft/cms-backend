import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsMobilePhone,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  first_name?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  middle_name?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  last_name?: string;

  @IsOptional()
  @IsEmail()
  @Transform(({ value }) => {
    return typeof value === 'string' ? value.toLowerCase() : value;
  })
  email_id?: string;

  @IsOptional()
  @IsMobilePhone('en-IN')
  mobile_number?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  designation?: string;

  @IsOptional()
  @IsUUID('4')
  reporting_manager_id: Uuid;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  group_ids?: Uuid[];

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one role is required',
  })
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  role_ids?: Uuid[];
}
