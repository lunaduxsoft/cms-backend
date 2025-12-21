import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { GlobalConfigType } from './infra/config/global-config.type';
import setupSwagger from './infra/swagger/swagger.setup';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { GlobalResponseInterceptor } from './interceptors/global-response.interceptor';
import helmet from 'helmet';
import { getCorsOrigin } from './infra/config/app.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService<GlobalConfigType>);

  //CORS
  const corsRegex = new RegExp(
    configService.getOrThrow('app.corsRegex', {
      infer: true,
    }),
  );

  // if (env !== 'production') {
  // app.enableCors({
  //   // origin: 'http://localhost:3000',
  //   // origin: (origin, callback) => {
  //   //   if (!origin) return callback(null, true);
  //   //   if (corsRegex.test(origin)) {
  //   //     return callback(null, true);
  //   //   }
  //   //   return callback(new Error('Not allowed by CORS'), false);
  //   // },

  //   //origin: getCorsOrigin(),
  //   origin: ['http://localhost:3000', 'http://hexa.localhost:8000'],
  //   credentials: true,
  //   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  //   allowedHeaders: [
  //     'Content-Type',
  //     'Authorization',
  //     'Accept',
  //     'Origin',
  //     'X-Requested-With',
  //     'subhost',
  //   ],
  // });
  // }

  app.enableCors({
    origin: ['http://localhost:8000', 'http://hexa.localhost:8000'],
    credentials: true,
  });
  console.log('getCorsOrigin()ppppppppppp:', getCorsOrigin());
  // Global use
  // app.use(new SecurityHeadersMiddleware().use);
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Prevents NestJS from auto-converting values
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    }),
  );

  app.useGlobalInterceptors(new GlobalResponseInterceptor());

  //helmet
  app.use(
    helmet({
      hsts: {
        maxAge: 31536000, // 1 year in seconds
        includeSubDomains: true,
        preload: true,
      },
      frameguard: { action: 'deny' }, // X-Frame-Options
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"], // tighten further later
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'https:', 'data:'],
          frameAncestors: ["'none'"], // Prevents embedding by any other page
          objectSrc: ["'none'"], // Blocks Flash, etc.
          baseUri: ["'self'"],
          // we can add more directives like 'script-src', etc.
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      xssFilter: true, // Legacy X-XSS-Protection header
      noSniff: true, // Prevents MIME sniffing
      dnsPrefetchControl: { allow: false },
      hidePoweredBy: true, // Removes X-Powered-By: Express
      permittedCrossDomainPolicies: { permittedPolicies: 'none' },
      crossOriginEmbedderPolicy: { policy: 'require-corp' },
      crossOriginResourcePolicy: { policy: 'same-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      originAgentCluster: true,
    }),
  );

  setupSwagger(app);

  await app.listen(configService.getOrThrow('app.port', { infer: true }));

  const httpUrl = await app.getUrl();
  console.info(`Server running at ${httpUrl}`);
  return app;
}
bootstrap();
