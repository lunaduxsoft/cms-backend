import { Module } from '@nestjs/common';
import { CaseWorkFlowTimeTriggerRuleModule } from './case-workflow-time-trigger-rule/case-workflow-time-trigger-rule.module';
import { CaseWorkFlowCreationRuleModule } from './case-workflow-creation-rule/case-workflow-creation-rule.module';
import { CaseWorkFlowUpdateRuleModule } from './case-workflow-update-rule/case-workflow-update-rule.module';
import { CaseWorkflowRulesProcessorModule } from './case-workflow-rules-processor/case-workflow-rules-processor.module';

@Module({
  imports: [
    CaseWorkFlowCreationRuleModule,
    CaseWorkFlowUpdateRuleModule,
    CaseWorkFlowTimeTriggerRuleModule,
    CaseWorkflowRulesProcessorModule,
  ],
})
export class CaseRulesModule {}
