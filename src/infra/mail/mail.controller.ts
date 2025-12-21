import { Controller, Post, Body } from '@nestjs/common';
import { MailService } from './services/mail.service';
import { MailDto } from './dto/mail.dto';
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}
}
