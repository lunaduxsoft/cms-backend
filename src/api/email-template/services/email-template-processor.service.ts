import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EmailTemplateEntity } from '../entities/email-template.entity';
import {
  EmailTemplateType,
  CommonPlaceholder,
  UrlPlaceholder,
} from 'src/constants/enums/system.enums';
import { PlaceholderContextDto } from '../dto/placeholder/placeholder-context.dto';
import { getConfig } from 'src/infra/config/app.config';
import { ClientEntity } from 'src/api/client-setup/entities/client.entity';
import { MailService } from 'src/infra/mail/services/mail.service';

interface PlaceholderProcessor {
  canProcess(placeholder: any): boolean;
  process(placeholder: any, content: string): string;
}

@Injectable()
export class EmailTemplateProcessorService {
  private readonly logger = new Logger(EmailTemplateProcessorService.name);
  private placeholderProcessors: PlaceholderProcessor[] = [];

  constructor(private readonly mailService: MailService) {
    this.initializePlaceholderProcessors();
  }

  private initializePlaceholderProcessors(): void {
    this.placeholderProcessors = [new UrlPlaceholderProcessor()];
  }

  async processAndSendEmail(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    templateType: EmailTemplateType,
    placeholderContext: PlaceholderContextDto,
  ): Promise<void> {
    try {
      const template = await this.getActiveTemplate(
        queryRunnerManager,
        templateType,
      );

      if (!template) {
        this.logger.warn(`No active template found for type: ${templateType}`);
        return;
      }

      const email = placeholderContext.recipient_email;
      const processedSubject = await this.replacePlaceholders(
        queryRunnerManager,
        tenantSchema,
        template.subject,
        placeholderContext,
      );
      const processedBody = await this.replacePlaceholders(
        queryRunnerManager,
        tenantSchema,
        template.body,
        placeholderContext,
      );

      await this.mailService.sendMail(
        email,
        processedSubject,
        processedBody,
        null,
        queryRunnerManager,
      );
    } catch (error) {
      this.logger.error('Error processing email template', error);
      throw error;
    }
  }

  private async getActiveTemplate(
    queryRunnerManager: EntityManager,
    templateType: EmailTemplateType,
  ): Promise<EmailTemplateEntity | null> {
    const templateRepository =
      queryRunnerManager.getRepository(EmailTemplateEntity);
    return await templateRepository.findOne({
      where: {
        template_type: templateType,
        is_active: true,
      },
    });
  }

  private async replacePlaceholders(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    content: string,
    placeholderContext: PlaceholderContextDto,
  ): Promise<string> {
    let processedContent = content;

    processedContent = await this.replaceCommonPlaceholders(
      queryRunnerManager,
      tenantSchema,
      processedContent,
      placeholderContext,
    );

    if (placeholderContext.placeholder_context?.length) {
      processedContent = this.replaceContextPlaceholders(
        processedContent,
        placeholderContext.placeholder_context,
      );
    }

    return processedContent;
  }

  private async replaceCommonPlaceholders(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    content: string,
    context: PlaceholderContextDto,
  ): Promise<string> {
    try {
      const baseDomain = getConfig().domain;
      const app_url = `https://${tenantSchema}.${baseDomain}`;

      const clientRepository = queryRunnerManager.getRepository(ClientEntity);

      const client = await clientRepository.findOne({
        where: {
          domain_name: tenantSchema,
        },
        select: ['name'],
      });

      const client_name = client?.name || context.client_name || '#';
      const commonReplacements = {
        [CommonPlaceholder.APP_URL]: app_url,
        [CommonPlaceholder.CLIENT_NAME]: client_name,
        [CommonPlaceholder.CLIENT_LOGO]: context.client_logo || '#',
        [CommonPlaceholder.RECIPIENT_NAME]: context.recipient_name || '#',
        [CommonPlaceholder.RECIPIENT_EMAIL]: context.recipient_email || '#',
      };

      return this.performReplacements(content, commonReplacements);
    } catch (error) {
      const commonReplacements = {
        [CommonPlaceholder.APP_URL]: context.app_url || '#',
        [CommonPlaceholder.CLIENT_NAME]: context.client_name || '#',
        [CommonPlaceholder.CLIENT_LOGO]: context.client_logo || '#',
        [CommonPlaceholder.RECIPIENT_NAME]: context.recipient_name || '#',
        [CommonPlaceholder.RECIPIENT_EMAIL]: context.recipient_email || '#',
      };
      return this.performReplacements(content, commonReplacements);
    }
  }

  private replaceContextPlaceholders(
    content: string,
    placeholders: any[],
  ): string {
    let processedContent = content;

    for (const placeholder of placeholders) {
      const processor = this.placeholderProcessors.find((p) =>
        p.canProcess(placeholder),
      );
      if (processor) {
        processedContent = processor.process(placeholder, processedContent);
      } else {
        this.logger.warn('No processor found for placeholder:', placeholder);
      }
    }

    return processedContent;
  }

  private performReplacements(
    content: string,
    replacements: Record<string, string>,
  ): string {
    let processedContent = content;

    Object.entries(replacements).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      processedContent = processedContent.replace(regex, value);
    });

    return processedContent;
  }
}

class UrlPlaceholderProcessor implements PlaceholderProcessor {
  canProcess(placeholder: any): boolean {
    return placeholder && placeholder.url !== undefined;
  }

  process(placeholder: any, content: string): string {
    const regex = new RegExp(`{{\\s*${UrlPlaceholder.URL}\\s*}}`, 'g');
    return content.replace(regex, placeholder.url || '#');
  }
}
