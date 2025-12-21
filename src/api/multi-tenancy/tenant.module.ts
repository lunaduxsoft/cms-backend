import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TenantConnectionService } from './tenant-connection.service';
import { TenantAuthGuard } from './guards/tenant.guard';
import { TenantMiddleware } from './middleware/tenant.middleware';
import { RepositoryProvider } from './repository-provider.service';
import { JwtAppModule } from 'src/infra/jwt/jwt.module';

@Module({
  imports: [JwtAppModule],
  providers: [TenantConnectionService, TenantAuthGuard, RepositoryProvider],
  exports: [
    TenantAuthGuard,
    JwtAppModule,
    RepositoryProvider,
    TenantConnectionService,
  ],
})
export class TenantModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenantMiddleware).exclude('onboard-client').forRoutes('*');
  }
}
