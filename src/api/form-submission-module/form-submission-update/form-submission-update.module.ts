import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormSubmissionModule } from '../form-submission/form-submission.module';
import { FormSubmissionUpdateController } from './form-submission-update.controller';
import { FormSubmissionUpdateService } from './services/form-submission-update.service';
import { FormUpdateUtilsService } from './services/form-update-utils.service';
import { FormSubmissionRolloverModule } from '../form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionUtilsModule } from '../form-submission-utils/form-submission-utils.module';
import { FormUpdateValidationService } from './services/form-update-validation.service';

@Module({
  imports: [
    TenantModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
  ],
  controllers: [FormSubmissionUpdateController],
  providers: [
    FormSubmissionUpdateService,
    FormUpdateUtilsService,
    FormUpdateValidationService,
  ],
  exports: [FormSubmissionUpdateService],
})
export class FormSubmissionUpdateModule {}
