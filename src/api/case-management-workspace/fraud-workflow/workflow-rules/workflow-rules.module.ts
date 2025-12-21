import { Module } from '@nestjs/common';
import { WorkflowRulesService } from './workflow-rules.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkflowRulesController } from './workflow-rules.controller';
import { RulesSqlBuilderModule } from 'src/api/rules-sql-builder/rules-sql-builder.module';

@Module({
  imports: [TenantModule, RulesSqlBuilderModule],
  providers: [WorkflowRulesService],
  controllers: [WorkflowRulesController],
  exports: [WorkflowRulesService],
})
export class WorkflowRulesModule {}
