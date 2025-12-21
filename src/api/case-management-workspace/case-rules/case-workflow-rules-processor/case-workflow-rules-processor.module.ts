import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RuleEvaluatorModule } from 'src/api/rule-evaluator/rule-evaluator.module';
import { CaseCreationRulesProcessorService } from './services/case-creation-rules-processor.service';
import { CaseUpdationRulesProcessorService } from './services/case-updation-rules-processor.service';
import { CaseTimeTriggerRulesProcessorService } from './services/time-trigger/case-time-trigger-rules-processor.service';
import { TatBreachCheckerService } from './services/time-trigger/tat-breach-checker.service';
import { TimeTriggerCronHelperService } from './services/time-trigger/time-trigger-cron-helper.service';
import { CaseNotificationActionModule } from '../../case-notification-action/case-notification-action.module';

@Module({
  imports: [
    TenantModule,
    RuleEvaluatorModule,
    CaseNotificationActionModule,
    ScheduleModule.forRoot(),
  ],
  providers: [
    CaseCreationRulesProcessorService,
    CaseUpdationRulesProcessorService,
    TimeTriggerCronHelperService,
    CaseTimeTriggerRulesProcessorService,
    TatBreachCheckerService,
  ],
  exports: [
    CaseCreationRulesProcessorService,
    CaseUpdationRulesProcessorService,
    TimeTriggerCronHelperService,
  ],
})
export class CaseWorkflowRulesProcessorModule {}
