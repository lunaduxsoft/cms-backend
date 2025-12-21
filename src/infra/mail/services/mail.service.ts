import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';
import { CreateEmailLogDto } from 'src/api/email-log/dto/create-email-log.dto';
import { EmailLogService } from 'src/api/email-log/email-log.service';
import { EmailStatus } from 'src/constants/enums/system.enums';
import { getConfig } from 'src/infra/config/app.config';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
@Injectable()
export class MailService implements OnModuleInit {
  private transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly emailLogService: EmailLogService) {}
  async onModuleInit() {
    try {
      this.transporter = nodemailer.createTransport({
        host: getConfig().smtpHost,
        port: getConfig().smtpPort,
        secure: getConfig().smtpPort === 465, // Use SSL for port 465, else TLS
        auth: {
          user: getConfig().smtpEmail,
          pass: getConfig().smtpPass,
        },
        pool: getConfig().smtpPool,
        maxConnections: getConfig().smtpMaxConnections,
        maxMessages: getConfig().smtpMaxMessages,
        rateLimit: getConfig().smtpRateLimit,
      } as SMTPTransport.Options);

      // Verify SMTP connection
      await this.transporter.verify();
      this.logger.log('SMTP Transporter successfully initialized.');
    } catch (error) {
      logError('Failed to initialize SMTP Transporter:', this.logger, error);
      throw new InternalServerErrorException('Failed to initialize SMTP');
    }
  }

  async sendMail(
    recipientEmail: string,
    subject: string,
    body: string,
    tenantConnection?: DataSource,
    queryRunnerManager?: EntityManager,
  ) {
    try {
      await this.transporter.sendMail({
        from: `"Fraud Sentinel" <${getConfig().smtpEmail}>`,
        to: recipientEmail,
        subject,
        html: body,
      });

      const emailLog: CreateEmailLogDto = {
        recipient_email: recipientEmail,
        subject: subject,
        body: body,
        status: EmailStatus.SENT,
      };

      await this.emailLogService.createLog(
        emailLog,
        tenantConnection,
        queryRunnerManager,
      );
    } catch (error) {
      const emailLog: CreateEmailLogDto = {
        recipient_email: recipientEmail,
        subject: subject,
        body: body,
        status: EmailStatus.FAILED,
      };
      await this.emailLogService.createLog(
        emailLog,
        tenantConnection,
        queryRunnerManager,
      );

      logError('Error sending email', this.logger, error);
      throw new InternalServerErrorException('Failed to send email');
    }
  }
}
