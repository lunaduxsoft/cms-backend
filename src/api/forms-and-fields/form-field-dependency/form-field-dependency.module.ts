import { Module } from '@nestjs/common';
import { FormFieldDependencyService } from './form-field-dependency.service';
import { FormFieldDependencyController } from './form-field-dependency.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  providers: [FormFieldDependencyService],
  controllers: [FormFieldDependencyController],
})
export class FormFieldDependencyModule {}
