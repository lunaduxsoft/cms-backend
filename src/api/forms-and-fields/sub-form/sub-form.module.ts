import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { SubFormService } from './sub-form.service';
import { SubFormController } from './sub-form.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [SubFormService],
  controllers: [SubFormController],
})
export class SubFormModule {}
