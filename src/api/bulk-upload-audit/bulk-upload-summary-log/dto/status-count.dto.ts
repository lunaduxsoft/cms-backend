import { IsNumber, IsNotEmpty } from 'class-validator';

export class StatusCountDto {
  @IsNotEmpty()
  @IsNumber()
  success: number;

  @IsNotEmpty()
  @IsNumber()
  failed: number;
}
