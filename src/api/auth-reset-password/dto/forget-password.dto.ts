import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgotPasswordDto {
  @IsNotEmpty()
  @IsEmail()
  @Transform(({ value }) => {
    return typeof value === 'string' ? value.toLowerCase() : value;
  })
  email: string;
}
