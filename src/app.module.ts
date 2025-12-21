import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './infra/config/app.config';
import databaseConfig from './infra/database/config/database-config';
import { DatabaseModule } from './infra/database/database.module';
import { ApiModule } from './api/api.module';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AllExceptionsFilter } from './utils/exception-filter/all-exception.filter';
import { SeederModule } from './seeder/seeder.module';
import { BullModule as BullMqModule } from '@nestjs/bullmq';
import { ThrottlerModule } from '@nestjs/throttler';
import { CustomThrottlerGuard } from './utils/guards/custom-throttle.guard';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { RedisModule } from './infra/redis/redis.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60,
          limit: 10,
        },
      ],
    }),

    BullMqModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      load: [appConfig, databaseConfig],
    }),
    EventEmitterModule.forRoot(),
    DatabaseModule,
    SeederModule,
    RedisModule,
    ApiModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: CustomThrottlerGuard,
    },
  ],
})
export class AppModule {}
