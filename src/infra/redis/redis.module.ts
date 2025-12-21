import { Module, Global } from '@nestjs/common';
import { RedisModule as IORedisModule } from '@nestjs-modules/ioredis';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [
    ConfigModule,
    IORedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        type: 'single',
        // options: {
        //   host: configService.get('app.redisHost'),
        //   port: configService.get('app.redisPort'),
        //   password: configService.get('app.redisSecret'),
        //   db: configService.get('app.redisDb'),
        //   keyPrefix: configService.get('app.redisPrefix'),
        //   //   retryStrategy: times => Math.min(times * 50, 2000),
        // } as RedisOptions,
        config: {
          host: configService.get('app.redisHost'),
          port: configService.get('app.redisPort'),
          password: configService.get('app.redisSecret'),
          db: configService.get('app.redisDb'),
          keyPrefix: configService.get('app.redisPrefix'),
        },
      }),
    }),
  ],
  exports: [IORedisModule],
})
export class RedisModule {}
