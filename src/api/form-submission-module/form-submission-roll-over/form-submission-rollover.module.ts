import { Module } from '@nestjs/common';
import { FormSubmissionRolloverService } from './services/form-submission-rollover.service';
import { FormSubmissionRolloverUtilsService } from './services/form-submission-rollover-utils.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormSubmissionUtilsModule } from '../form-submission-utils/form-submission-utils.module';

@Module({
  imports: [TenantModule, FormSubmissionUtilsModule],
  providers: [
    FormSubmissionRolloverService,
    FormSubmissionRolloverUtilsService,
  ],
  exports: [FormSubmissionRolloverService, FormSubmissionRolloverUtilsService],
})
export class FormSubmissionRolloverModule {}
