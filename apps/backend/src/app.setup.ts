import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { USER_ID_HEADER } from '@clearcharge/shared';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { requestLogger } from './common/request-logger.middleware';
import { ENV } from './config/config.module';
import type { Env } from './config/env';

/** Everything the HTTP layer needs, shared by the server and the integration tests. */
export function configureApp(app: INestApplication) {
  const env = app.get<Env>(ENV);

  app.setGlobalPrefix('api');
  app.use(requestLogger);
  app.useGlobalFilters(new ApiExceptionFilter());
  app.enableCors({ origin: env.CORS_ORIGINS, allowedHeaders: ['content-type', USER_ID_HEADER] });
  app.enableShutdownHooks();

  const document = new DocumentBuilder()
    .setTitle('ClearCharge API')
    .setDescription('Energy mix of Great Britain, cleanest charging window and reservations.')
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, document));
}
