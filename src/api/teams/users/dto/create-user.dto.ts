import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsMobilePhone,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { UserType } from 'src/constants/enums/system.enums';

export class CreateUserDto {
  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsOptional()
  @IsString()
  employee_id: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  first_name: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  middle_name?: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  last_name: string;

  @IsNotEmpty()
  @IsEmail()
  @Transform(({ value }) => {
    return typeof value === 'string' ? value.toLowerCase() : value;
  })
  email_id: string;

  @IsNotEmpty()
  @IsUUID('4')
  country_id: Uuid;

  @IsOptional()
  @IsMobilePhone('en-IN')
  mobile_number: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9\s_\-()]+$/, {
    message:
      'Only letters, numbers, spaces, underscores, and hyphens are allowed',
  })
  designation: string;

  @IsNotEmpty()
  @IsEnum(UserType)
  user_type: UserType;

  @IsOptional()
  @IsUUID('4')
  reporting_manager_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  timezone_id: Uuid;

  @IsNotEmpty()
  @IsBoolean()
  send_invite: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  group_ids: Uuid[];

  @IsNotEmpty({ each: true })
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one role is required',
  })
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  role_ids: Uuid[];
}
