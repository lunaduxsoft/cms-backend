import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateOrganizationProfileDto {
  @IsString()
  @IsNotEmpty()
  name: string;
} 