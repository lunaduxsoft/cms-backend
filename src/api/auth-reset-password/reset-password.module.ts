import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ConfigModule } from '@nestjs/config';
import { ResetPasswordService } from './reset-password.service';
import { ResetPasswordController } from './reset-password.controller';
import { AuthModule } from '../auth/auth.module';
import { MailModule } from 'src/infra/mail/mail.module';
import { UserModule } from '../teams/users/users.module';

@Module({
  imports: [TenantModule, ConfigModule, AuthModule, UserModule, MailModule],
  providers: [ResetPasswordService],
  controllers: [ResetPasswordController],
})
export class ResetPasswordModule {}
