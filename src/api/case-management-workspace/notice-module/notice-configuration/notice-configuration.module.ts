import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { NoticeConfigurationService } from './notice-configuration.service';
import { NoticeConfigurationController } from './notice-configuration.controller';
import { FormSubmissionModule } from 'src/api/form-submission-module/form-submission/form-submission.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule, FormSubmissionModule],
  controllers: [NoticeConfigurationController],
  providers: [NoticeConfigurationService],
})
export class NoticeConfigurationModule {}
