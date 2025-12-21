import { Module } from '@nestjs/common';
import { FormFieldPermissionController } from './form-field-permission.controller';
import { FormFieldPermissionService } from './form-field-permission.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  controllers: [FormFieldPermissionController],
  providers: [FormFieldPermissionService],
  exports: [FormFieldPermissionService],
})
export class FormFieldPermissionModule {}
