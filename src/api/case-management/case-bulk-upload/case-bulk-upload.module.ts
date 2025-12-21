import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseBulkUploadService } from './services/upload/case-bulk-upload.service';
import { RbacModule } from '../../rbac/rbac.module';
import { CaseBulkUploadController } from './case-bulk-upload.controller';
import { CaseTemplateGenerationService } from './services/template-generation/case-template-generation.service';
import { CaseTemplateGenerationUtilsService } from './services/template-generation/case-template-generation-utils.service';
import { CaseBulkUploadProcessorService } from './services/excel-preprocessor/case-bulk-upload-preprocessor.service';
import { BullModule } from '@nestjs/bullmq';
import { CaseBulkUploadQueueService } from './services/queue/case-bulk-upload-queue.service';
import { CaseBulkUploadUtilsService } from './services/upload/case-bulk-upload-utils.service';
import { FormRulesModule } from 'src/api/form-rules/form-rules.module';
import { CaseCreationPipelineService } from './services/upload/case-creation-pipeline.service';
import { FormSubmissionModule } from 'src/api/form-submission-module/form-submission/form-submission.module';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';
import { CaseCreationUtilsModule } from '../case-creation-utils/case-creation-utils.module';
import { CaseWorkflowManagerModule } from '../case-workflow-manager/case-workflow-manager-module';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BulkUploadSummaryLogModule } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.module';
import { CaseFormSubmissionUploadModule } from '../case-form-submission-bulk-upload/case-form-submission-upload.module';

@Module({
  imports: [
    FormRulesModule,
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-case-queue',
    }),
    CaseCreationUtilsModule,
    FormSubmissionModule,
    CaseAuditTrailModule,
    CaseWorkflowManagerModule,
    BulkUploadAuditLogModule,
    BulkUploadSummaryLogModule,
    CaseFormSubmissionUploadModule,
  ],
  controllers: [CaseBulkUploadController],
  providers: [
    CaseTemplateGenerationUtilsService,
    CaseTemplateGenerationService,
    CaseBulkUploadProcessorService,
    CaseBulkUploadService,
    CaseBulkUploadQueueService,
    CaseBulkUploadUtilsService,
    CaseCreationPipelineService,
  ],
})
export class CaseBulkUploadModule {}
