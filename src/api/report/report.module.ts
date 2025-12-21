import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RuleEvaluatorModule } from '../rule-evaluator/rule-evaluator.module';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { ReportProcessor } from './report.processor';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportEntity } from './entities/report.entity';
import { ReportConditionEntity } from './entities/report-condition.entity';
import { ReportColumnEntity } from './entities/report-column.entity';
import { ReportCaseDetailsEntity } from './entities/report-case-details.entity';
import { ReportLogEntity } from './entities/report-log.entity';
import { EmailTemplateModule } from '../email-template/email-template.module';

@Module({
  imports: [
    TenantModule,
    RuleEvaluatorModule,
    TypeOrmModule.forFeature([
      ReportEntity,
      ReportConditionEntity,
      ReportColumnEntity,
      ReportCaseDetailsEntity,
      ReportLogEntity,
    ]),
    BullModule.registerQueue({
      name: 'report-generation',
    }),
    EmailTemplateModule,
  ],
  providers: [ReportService, ReportProcessor],
  controllers: [ReportController],
  exports: [ReportService],
})
export class ReportModule {}
