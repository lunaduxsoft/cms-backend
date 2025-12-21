import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateTimezoneDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  offset: string;

  @IsString()
  @IsNotEmpty()
  region: string;

  @IsOptional()
  @IsString()
  reference_id?: string;
}
