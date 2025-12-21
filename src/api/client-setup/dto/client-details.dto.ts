import { IsEnum, IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import {
  ClientInfrastructure,
  ClientStatus,
  EncryptionApproach,
} from 'src/constants/enums/system.enums';
import { UserDetailDto } from './user-details.dto';
import { Type } from 'class-transformer';

export class ClientDetailsDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  domain_name: string;

  @IsNotEmpty()
  @IsString()
  city: string;

  @IsNotEmpty()
  @IsString()
  zipcode: string;

  @IsNotEmpty()
  @IsString()
  address: string;

  @IsNotEmpty()
  @IsString()
  website: string;

  @IsNotEmpty()
  @IsEnum(ClientInfrastructure)
  infrastructure: ClientInfrastructure;

  @IsNotEmpty()
  @IsEnum(EncryptionApproach)
  encryption_approach: EncryptionApproach;

  @IsNotEmpty()
  @IsString()
  poc_name: string;

  @IsNotEmpty()
  @IsString()
  poc_email: string;

  @IsNotEmpty()
  @IsString()
  poc_mobile_number: string;

  @IsNotEmpty()
  @IsString()
  poc_designation: string;

  @IsNotEmpty()
  @Type(() => UserDetailDto)
  @ValidateNested({ each: true })
  users: UserDetailDto[];

  @IsNotEmpty()
  subscription_plan: { name: string };

  @IsNotEmpty()
  country: { name: string };

  @IsNotEmpty()
  state: { name: string };

  @IsNotEmpty()
  @IsEnum(ClientStatus)
  status: ClientStatus;
}
