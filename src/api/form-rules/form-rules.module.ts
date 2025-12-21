import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormRuleService } from './services/form-rules.service';
import { FormRulesController } from './form-rules.controller';
import { RuleEvaluatorModule } from '../rule-evaluator/rule-evaluator.module';
import { RbacModule } from '../rbac/rbac.module';
import { FormRuleTriggerService } from './services/form-rule-trigger.service';
import { FormRulesWriteService } from './services/form-rules-write.service';

@Module({
  imports: [TenantModule, RbacModule, RuleEvaluatorModule],
  providers: [FormRuleService, FormRuleTriggerService, FormRulesWriteService],
  controllers: [FormRulesController],
  exports: [FormRuleTriggerService],
})
export class FormRulesModule {}
