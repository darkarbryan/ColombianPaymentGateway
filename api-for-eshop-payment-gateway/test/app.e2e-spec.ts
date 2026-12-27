import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/shared/http/configure-app';
import { configureOpenApi } from './../src/shared/http/configure-openapi';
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
    configureApp(app);
    configureOpenApi(app);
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

  it('GET /api/docs-json', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(response.body.paths['/api/v1/health']).toBeDefined();
    expect(response.body.paths['/api/v1/products/{productId}']).toBeDefined();
    expect(response.body.paths['/api/v1/checkouts']).toBeDefined();
    expect(response.body.paths['/api/v1/payments/{reference}']).toBeDefined();
  });

  afterEach(async () => {
    await app.close();
  });
});
