import { Module } from '@nestjs/common';
import { FormSubmissionUtilService } from './services/form-submission-util.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormSubmissionAttachmentService } from './services/form-submission-attachments.service';
import { FormSubmissionUtilsController } from './form-submission-utils.controller';
import { StorageProviderModule } from 'src/api/storage-provider/storage-provider.module';

@Module({
  imports: [TenantModule, StorageProviderModule],
  controllers: [FormSubmissionUtilsController],
  providers: [FormSubmissionUtilService, FormSubmissionAttachmentService],
  exports: [FormSubmissionUtilService, FormSubmissionAttachmentService],
})
export class FormSubmissionUtilsModule {}
