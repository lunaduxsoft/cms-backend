import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './services/tasks.service';
import { TasksSubmissionService } from './services/task-submission.service';
import { CaseModule } from 'src/api/case-management/case/case.module';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { FormSubmissionRolloverModule } from 'src/api/form-submission-module/form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionModule } from 'src/api/form-submission-module/form-submission/form-submission.module';
import { FormSubmissionUtilsModule } from 'src/api/form-submission-module/form-submission-utils/form-submission-utils.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    FormSubmissionModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
    CaseModule,
  ],
  providers: [TasksService, TasksSubmissionService],
  controllers: [TasksController],
})
export class TasksModule {}
