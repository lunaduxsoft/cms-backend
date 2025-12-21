import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsIn,
  IsMobilePhone,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class UserBulkUploadRowDto {
  @IsOptional()
  @IsString()
  employee_id: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

  @IsNotEmpty()
  @IsString()
  first_name: string;

  @IsOptional()
  @IsString()
  middle_name?: string;

  @IsNotEmpty()
  @IsString()
  last_name: string;

  @IsNotEmpty()
  @IsString()
  country: string;

  @IsNotEmpty()
  @IsEmail({}, { message: 'Invalid email format' })
  email_id: string;

  @IsOptional()
  @IsMobilePhone()
  mobile_number: string;

  @IsNotEmpty()
  @IsString()
  designation: string;

  @IsNotEmpty()
  @IsString()
  user_type: string;

  @IsNotEmpty()
  @IsString()
  reporting_manager: string;

  @IsNotEmpty()
  @IsString()
  timezone: string;

  @IsArray()
  @ArrayNotEmpty({ message: 'Roles must be a non-empty array' })
  @IsString({ each: true })
  roles: string | string[];

  @IsOptional()
  @IsNumber()
  rowNumber?: number;

  @IsNotEmpty()
  @IsString()
  @IsIn(['CREATE', 'UPDATE'], {
    message: 'action_type must be CREATE or UPDATE',
  })
  action_type: 'CREATE' | 'UPDATE';
}
