import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';
import { configureApp } from './shared/http/configure-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  configureApp(app);
  app.enableCors({
    origin: process.env.CORS_ORIGIN,
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
