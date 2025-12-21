import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseFormSubmissionUploadService } from '../case-form-submission-bulk-upload/services/case-form-submission-upload.service';
import { BullModule } from '@nestjs/bullmq';
import { CaseFormSubmissionQueueService } from './services/queue/case-form-submission-queue.service';
import { CaseFormSubmissionUploadController } from './case-form-submission-upload.controller';
import { CaseFormTemplateGenerationService } from './services/template-generation/case-form-template-generation.service';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BulkUploadSummaryLogModule } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.module';
import { FormSubmissionRolloverModule } from 'src/api/form-submission-module/form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionUtilsModule } from 'src/api/form-submission-module/form-submission-utils/form-submission-utils.module';
import { FormSubmissionModule } from 'src/api/form-submission-module/form-submission/form-submission.module';
import { ExcelFormFieldsMappingService } from './services/utils/excel-form-fields-mapping.service';

@Module({
  imports: [
    TenantModule,
    FormSubmissionModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
    BullModule.registerQueue({
      name: 'bulk-upload-form-submission',
    }),
    BulkUploadAuditLogModule,
    BulkUploadSummaryLogModule,
  ],
  controllers: [CaseFormSubmissionUploadController],
  providers: [
    CaseFormTemplateGenerationService,
    CaseFormSubmissionUploadService,
    CaseFormSubmissionQueueService,
    ExcelFormFieldsMappingService,
  ],
  exports: [ExcelFormFieldsMappingService],
})
export class CaseFormSubmissionUploadModule {}
