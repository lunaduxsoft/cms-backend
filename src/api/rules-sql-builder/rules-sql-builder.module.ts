import { Module } from '@nestjs/common';
import { RulesSqlBuilderService } from './rules-sql-builder.service';

@Module({
  providers: [RulesSqlBuilderService],
  exports: [RulesSqlBuilderService],
})
export class RulesSqlBuilderModule {}
