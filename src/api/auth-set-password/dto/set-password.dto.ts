import { IsNotEmpty, IsString } from 'class-validator';

export class SetPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Password should not be empty' })
  password: string;
}
