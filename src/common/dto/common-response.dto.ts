import { Expose } from 'class-transformer';

export class CommonResponseDto {
  @Expose()
  message?: string;

  @Expose()
  data?: any;

  [key: string]: any;
}
