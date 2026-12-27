import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';
import { configureApp } from './shared/http/configure-app';
import { configureOpenApi } from './shared/http/configure-openapi';
import { readCorsOrigins } from './shared/http/cors-origins';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    bodyParser: false,
  });

  configureApp(app);
  configureOpenApi(app);
  app.enableCors({
    origin: readCorsOrigins(process.env.CORS_ORIGIN ?? ''),
  });

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
void bootstrap();
