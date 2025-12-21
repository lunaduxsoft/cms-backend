import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateEntityDto {
  @IsOptional()
  @IsString()
  reference_id: string;

  @IsNotEmpty()
  @IsString()
  name: string;
}
