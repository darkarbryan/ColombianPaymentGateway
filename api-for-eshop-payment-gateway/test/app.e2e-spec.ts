import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { FriendlyExceptionFilter } from './../src/shared/http/friendly-exception.filter';
import { correlationMiddleware } from './../src/shared/http/correlation.middleware';
import { databaseHealthPort } from './../src/modules/health/ports/database-health.port';
import { paymentGatewayHealthPort } from './../src/modules/health/ports/payment-gateway-health.port';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(databaseHealthPort)
      .useValue({ ping: async () => undefined })
      .overrideProvider(paymentGatewayHealthPort)
      .useValue({ ping: async () => undefined })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(correlationMiddleware);
    app.useGlobalFilters(new FriendlyExceptionFilter());
    await app.init();
  });

  it('GET /api/v1/health', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('GET /api/v1/health/payment-gateway', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health/payment-gateway')
      .expect(200)
      .expect({ status: 'ok' });
  });

  afterEach(async () => {
    await app.close();
  });
});
