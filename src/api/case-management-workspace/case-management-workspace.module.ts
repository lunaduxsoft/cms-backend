import { Module } from '@nestjs/common';
import { CaseNotificationActionModule } from './case-notification-action/case-notification-action.module';
import { CaseRulesModule } from './case-rules/case-rules.module';
import { CaseSubStatusModule } from './case-sub-status/case-sub-status.module';
import { FraudWorkflowModule } from './fraud-workflow/fraud-workflow.module';
import { InvestigationCoreModule } from './investigation-module/investigation-module.module';
import { NoticeCoreModule } from './notice-module/notice-module.module';

@Module({
  imports: [
    CaseNotificationActionModule,
    CaseRulesModule,
    CaseSubStatusModule,
    FraudWorkflowModule,
    InvestigationCoreModule,
    NoticeCoreModule,
  ],
})
export class CaseManagementWorkspaceModule {}
