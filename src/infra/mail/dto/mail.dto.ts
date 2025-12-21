import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class MailDto {
  @IsEmail({}, { message: 'Invalid email format' })
  @IsNotEmpty({ message: 'Recipient email is required' })
  to: string;

  @IsString()
  @IsNotEmpty({ message: 'Subject is required' })
  subject: string;

  @IsString()
  @IsNotEmpty({ message: 'Body content is required' })
  body: string;
}
