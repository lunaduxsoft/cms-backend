import { Module } from '@nestjs/common';
import { CaseTimeTriggerCronService } from './case-time-trigger/case-time-trigger-cron.service';
import { ScheduleModule } from '@nestjs/schedule';
import { CaseWorkflowRulesProcessorModule } from '../case-management-workspace/case-rules/case-workflow-rules-processor/case-workflow-rules-processor.module';

@Module({
  imports: [ScheduleModule.forRoot(), CaseWorkflowRulesProcessorModule],
  providers: [CaseTimeTriggerCronService],
})
export class CronJobsModule {}
