import { InviteUserService } from './invite-user.service';
import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ConfigModule } from '@nestjs/config';
import { InviteUserController } from './invite-user.controller';
import { EmailTemplateModule } from '../email-template/email-template.module';

@Module({
  imports: [TenantModule, ConfigModule, EmailTemplateModule],
  providers: [InviteUserService],
  controllers: [InviteUserController],
  exports: [InviteUserService],
})
export class InviteUserModule {}
