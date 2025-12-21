import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseService } from './services/case.service';
import { CaseController } from './case.controller';
import { CaseWorkflowManagerModule } from '../case-workflow-manager/case-workflow-manager-module';
import { CaseDetailLoaderService } from './services/loader-service/case-detail-loader.service';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';
import { BullModule } from '@nestjs/bull';
import { CaseCreationService } from './services/case-creation.service';
import { CaseFilterService } from './services/case-filter.service';
import { CaseCreatedListener } from './listeners/case-created.listener';
import { CaseCreatedEvent } from './events/case-created.event';
import { CaseUpdatedEvent } from './events/case-updated.event';
import { CaseUpdatedListener } from './listeners/case-updated.listener';
import { CaseUpdateService } from './services/case-update.service';
import { CaseUtilsService } from './services/case-utils.service';
import { CaseListService } from './services/case-list.service';
import { CaseTatModule } from 'src/api/case-management/case-tat/case-tat.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { FormSubmissionModule } from 'src/api/form-submission-module/form-submission/form-submission.module';
import { CaseCreationUtilsModule } from '../case-creation-utils/case-creation-utils.module';
import { CaseWorkflowRulesProcessorModule } from 'src/api/case-management-workspace/case-rules/case-workflow-rules-processor/case-workflow-rules-processor.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    CaseCreationUtilsModule,
    FormSubmissionModule,
    CaseAuditTrailModule,
    CaseWorkflowManagerModule,
    BullModule.registerQueue({
      name: 'case-bulk-upload-queue',
    }),
    CaseWorkflowRulesProcessorModule,
    CaseTatModule,
  ],
  controllers: [CaseController],
  providers: [
    CaseService,
    CaseListService,
    CaseCreationService,
    CaseDetailLoaderService,
    CaseUpdateService,
    CaseFilterService,
    CaseCreatedEvent,
    CaseCreatedListener,
    CaseUpdatedEvent,
    CaseUpdatedListener,
    CaseUtilsService,
  ],
  exports: [CaseUtilsService, CaseCreationService],
})
export class CaseModule {}
