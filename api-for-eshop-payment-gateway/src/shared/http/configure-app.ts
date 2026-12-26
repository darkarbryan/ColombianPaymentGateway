import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { correlationMiddleware } from './correlation.middleware';
import { FriendlyExceptionFilter } from './friendly-exception.filter';

/** Applies the shared HTTP prefix, URI versioning and request protections. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.use(correlationMiddleware);
  app.useGlobalFilters(app.get(FriendlyExceptionFilter));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
