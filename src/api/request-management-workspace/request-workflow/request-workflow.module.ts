import { Module } from '@nestjs/common';
import { RequestWorkflowUpdateRuleModule } from './request-workflow-update-rule/request-workflow-update-rule.module';
import { RequestWorkflowSubmissionRuleModule } from './request-workflow-submission-rule/request-workflow-submission-rule.module';
import { RequestWorkflowRulesProcessorModule } from './request-workflow-rules-processor/request-workflow-rules-processor.module';

@Module({
  imports: [
    RequestWorkflowSubmissionRuleModule,
    RequestWorkflowUpdateRuleModule,
    RequestWorkflowRulesProcessorModule,
  ],
})
export class RequestWorfklowModule {}
