import { Module } from '@nestjs/common';
import { CriteriaParserService } from './parser/criteria-parser.service';
import { RulesEvaluatorController } from './rule-evaluator.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RuleEvaluatorService } from './services/rule-evaluator.service';
import { CaseRuleInputResolverService } from './services/resolvers/case-rule-input-resolver.service';
import { RequestRuleInputResolverService } from './services/resolvers/request-rule-input-resolver.service';

@Module({
  imports: [TenantModule],
  controllers: [RulesEvaluatorController],
  providers: [
    RuleEvaluatorService,
    CriteriaParserService,
    CaseRuleInputResolverService,
    RequestRuleInputResolverService,
  ],
  exports: [
    RuleEvaluatorService,
    CriteriaParserService,
    CaseRuleInputResolverService,
    RequestRuleInputResolverService,
  ],
})
export class RuleEvaluatorModule {}
