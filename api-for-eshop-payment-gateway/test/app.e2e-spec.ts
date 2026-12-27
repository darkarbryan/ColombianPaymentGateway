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

    app = moduleFixture.createNestApplication({ bodyParser: false });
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

  it('sets security headers and rejects a payment reference that is not a UUID', async () => {
    const health = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-powered-by']).toBeUndefined();

    const payment = await request(app.getHttpServer())
      .get('/api/v1/payments/not-a-uuid')
      .expect(400);

    expect(payment.body.code).toBe('VALIDATION_ERROR');
    expect(payment.body.correlationId).toEqual(expect.any(String));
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
