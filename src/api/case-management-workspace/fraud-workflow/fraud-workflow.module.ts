import { Module } from '@nestjs/common';
import { WorkflowGroupConditionModule } from './workflow-group-condition/workflow-group-condition.module';
import { WorkflowGroupDocumentModule } from './workflow-group-documents/workflow-group-documents.module';
import { WorkflowGroupLevelModule } from './workflow-group-level/workflow-group-level.module';
import { WorkflowRulesModule } from './workflow-rules/workflow-rules.module';
import { WorkflowUserLevelModule } from './workflow-user-level/workflow-user-level.module';
import { WorkflowUserLevelTatModule } from './workflow-user-tat/workflow-user-tat.module';
import { WorkflowModule } from './workflow/workflow.module';
import { WorkflowGroupDefaultCtaModule } from './workflow-group-default-cta/workflow-group-default-cta.module';
import { WorkflowUserUpdateCaseConfigModule } from './workflow-user-update-case-config/workflow-user-update-case-config.module';

@Module({
  imports: [
    WorkflowModule,
    WorkflowRulesModule,
    WorkflowGroupLevelModule,
    WorkflowUserLevelModule,
    WorkflowUserLevelTatModule,
    WorkflowGroupDocumentModule,
    WorkflowGroupConditionModule,
    WorkflowGroupDefaultCtaModule,
    WorkflowUserUpdateCaseConfigModule,
  ],
})
export class FraudWorkflowModule {}
