import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormSubmissionController } from './form-submission.controller';
import { FormSubmissionTransformer } from './services/transformer-service/form-submission-transformer.service';
import { FormFetcherService } from './services/fetcher service/form-fetcher.service';
import { FormSubmissionFetcherService } from './services/fetcher service/form-submission-fetcher.service';
import { FormSubmissionService } from './services/form-submission/form-submission.service';
import { FormSubmissionRolloverModule } from '../form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionUtilsModule } from '../form-submission-utils/form-submission-utils.module';
import { FormSubmissionWriteService } from './services/form-submission/form-submission-write.service';
import { SubFormSubmissionWriteService } from './services/form-submission/sub-form-submission-write.service';

@Module({
  imports: [
    TenantModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
  ],
  controllers: [FormSubmissionController],
  providers: [
    FormSubmissionService,
    FormSubmissionWriteService,
    FormSubmissionTransformer,
    FormFetcherService,
    FormSubmissionFetcherService,
    SubFormSubmissionWriteService,
  ],
  exports: [
    FormSubmissionService,
    FormSubmissionWriteService,
    FormFetcherService,
  ],
})
export class FormSubmissionModule {}
