import { Module } from '@nestjs/common';
import { FormController } from './form.controller';
import { FormService } from './services/form.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormUtilsService } from './services/form-utils.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [FormController],
  providers: [FormService, FormUtilsService],
})
export class FormModule {}
