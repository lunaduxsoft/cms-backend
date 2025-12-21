import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { GlobalConfigType } from 'src/infra/config/global-config.type';

function setupSwagger(app: INestApplication): OpenAPIObject {
  const configService = app.get(ConfigService<GlobalConfigType>);
  const appName = configService.getOrThrow('app.name', { infer: true });

  const config = new DocumentBuilder()
    .setTitle(appName)
    .setDescription('Fraud Sentinel - API Documentation')
    .setVersion('1.0.0')
    .setContact(
      'Fraud Sentinel',
      'https://fraudsentinel.com',
      'pratham.dharawat@dbtpl.com',
    )
    .addApiKey({ type: 'apiKey', name: 'Api-Key', in: 'header' }, 'Api-Key')
    .addServer(
      configService.getOrThrow('app.url', { infer: true }),
      'Environment',
    )
    .addServer('https://server.com', 'Staging') // when app on staging
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document, {
    customSiteTitle: appName,
    jsonDocumentUrl: 'swagger/json',
  });
  return document;
}

export default setupSwagger;
