import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { SetPasswordService } from './set-password.service';
import { SetPasswordController } from './set-password.controller';
import { UserModule } from '../teams/users/users.module';

@Module({
  imports: [TenantModule, UserModule],
  controllers: [SetPasswordController],
  providers: [SetPasswordService],
  exports: [SetPasswordService],
})
export class SetPasswordModule {}
