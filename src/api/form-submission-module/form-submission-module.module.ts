import { Module } from '@nestjs/common';
import { FormSubmissionRolloverModule } from './form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionUpdateModule } from './form-submission-update/form-submission-update.module';
import { FormSubmissionUtilsModule } from './form-submission-utils/form-submission-utils.module';
import { FormSubmissionModule } from './form-submission/form-submission.module';

@Module({
  imports: [
    FormSubmissionModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
    FormSubmissionUpdateModule,
  ],
})
export class FormSubmissionCoreModule {}
