import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { correlationMiddleware } from './correlation.middleware';
import { FriendlyExceptionFilter } from './friendly-exception.filter';
import { rateLimitMiddleware } from './rate-limit.middleware';

const requestBodyLimit = '32kb';

/** Applies the shared HTTP prefix, URI versioning and request protections. */
export function configureApp(app: INestApplication): void {
  const httpApp = app as NestExpressApplication;

  httpApp.useSecurityHeaders({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        upgradeInsecureRequests: null,
      },
    },
  });
  httpApp.set('trust proxy', 1);
  app.use(correlationMiddleware);
  httpApp.useBodyParser('json', { limit: requestBodyLimit });

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.use(rateLimitMiddleware);
  app.useGlobalFilters(app.get(FriendlyExceptionFilter));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
