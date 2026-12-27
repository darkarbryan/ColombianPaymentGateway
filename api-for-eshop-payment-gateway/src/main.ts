import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';
import { configureApp } from './shared/http/configure-app';
import { configureOpenApi } from './shared/http/configure-openapi';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  configureApp(app);
  configureOpenApi(app);
  app.enableCors({
    origin: process.env.CORS_ORIGIN,
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
