import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestWorkflowSubmissionRuleController } from './request-workflow-submission-rule.controller';
import { RequestWorkflowSubmissionRuleService } from './services/request-workflow-submission.service';
import { RequestWorkflowSubmissionWriteService } from './services/request-workflow-submission-write.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [RequestWorkflowSubmissionRuleController],
  providers: [
    RequestWorkflowSubmissionRuleService,
    RequestWorkflowSubmissionWriteService,
  ],
})
export class RequestWorkflowSubmissionRuleModule {}
