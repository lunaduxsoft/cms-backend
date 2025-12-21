import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RuleEvaluatorModule } from 'src/api/rule-evaluator/rule-evaluator.module';
import { RequestSubmissionRulesProcessorService } from './services/request-submission-rules-processor.service';
import { RequestUpdationRulesProcessorService } from './services/request-updation-rules-processor.service';
import { RequestNotificationActionModule } from 'src/api/request-management-workspace/request-notification-action/request-notification-action.module';

@Module({
  imports: [
    TenantModule,
    RuleEvaluatorModule,
    RequestNotificationActionModule,
    ScheduleModule.forRoot(),
  ],
  providers: [
    RequestSubmissionRulesProcessorService,
    RequestUpdationRulesProcessorService,
  ],
  exports: [
    RequestSubmissionRulesProcessorService,
    RequestUpdationRulesProcessorService,
  ],
})
export class RequestWorkflowRulesProcessorModule {}
