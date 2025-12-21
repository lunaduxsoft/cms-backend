import { Module } from '@nestjs/common';
import { FormFieldCopyDownService } from './form-field-copy-down.service';
import { FormFieldCopyDownController } from './form-field-copy-down.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  providers: [FormFieldCopyDownService],
  controllers: [FormFieldCopyDownController],
})
export class FormFieldCopyDownModule {}
