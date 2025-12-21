import { Module } from '@nestjs/common';
import { EmailTemplateController } from './email-template.controller';
import { EmailTemplateService } from './services/email-template.service';
import { EmailTemplateProcessorService } from './services/email-template-processor.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { EmailLogModule } from 'src/api/email-log/email-log.module';

@Module({
  imports: [TenantModule, EmailLogModule],
  controllers: [EmailTemplateController],
  providers: [EmailTemplateService, EmailTemplateProcessorService],
  exports: [EmailTemplateService, EmailTemplateProcessorService],
})
export class EmailTemplateModule {}
