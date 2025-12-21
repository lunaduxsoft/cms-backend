import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { UserType } from 'src/constants/enums/system.enums';

export class UserDetailDto {
  @IsNotEmpty()
  @IsString()
  employee_id: string;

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
  email_id: string;

  @IsNotEmpty()
  @IsString()
  mobile_number: string;

  @IsNotEmpty()
  @IsString()
  designation: string;

  @IsNotEmpty()
  country: { name: string };

  @IsNotEmpty()
  timezone: { name: string };
}
