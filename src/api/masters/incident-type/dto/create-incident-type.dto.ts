import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateIncidentTypeDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  reference_id?: string;

}
