import { jest } from '@jest/globals';
import { apiGet, apiPatch, apiPost, ApiClientError } from './api-client';

describe('apiGet', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.VITE_API_URL = 'http://localhost:3000';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns the parsed body when the response is ok', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: true,
        json: async () => ({ status: 'ok' }),
      } as Response),
    ) as typeof fetch;

    await expect(apiGet('/api/v1/health')).resolves.toEqual({ status: 'ok' });
  });

  it('returns the safe backend message when the response fails', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: false,
        status: 503,
        json: async () => ({
          code: 'SERVICE_UNAVAILABLE',
          message: 'El servicio no está disponible. Intenta más tarde.',
          correlationId: 'corr-1',
        }),
      } as Response),
    ) as typeof fetch;

    await expect(apiGet('/api/v1/health')).rejects.toBeInstanceOf(ApiClientError);
  });

  it('hides an unsafe error body', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: false,
        status: 500,
        json: async () => ({ detail: 'stack trace' }),
      } as Response),
    ) as typeof fetch;

    await expect(apiGet('/api/v1/health')).rejects.toMatchObject({
      body: { message: 'No pudimos completar la operación. Intenta más tarde.' },
    });
  });

  it('uses a safe message when the request cannot be sent', async () => {
    global.fetch = jest.fn(async () => Promise.reject(new Error('offline'))) as typeof fetch;

    await expect(apiGet('/api/v1/health')).rejects.toMatchObject({
      body: { code: 'SERVICE_UNAVAILABLE' },
    });
  });
});

describe('apiPost', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.VITE_API_URL = 'http://localhost:3000';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('sends JSON and returns the parsed body', async () => {
    const fetchMock = jest.fn(async () =>
      Promise.resolve({
        ok: true,
        json: async () => ({ totalInCents: 12878500 }),
      } as Response),
    );
    global.fetch = fetchMock as typeof fetch;

    await expect(
      apiPost('/api/v1/checkouts/quote', { cityId: 'city-1' }),
    ).resolves.toEqual({ totalInCents: 12878500 });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/checkouts/quote',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cityId: 'city-1' }),
      },
    );
  });
});

describe('apiPatch', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.VITE_API_URL = 'http://localhost:3000';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('sends JSON and returns the parsed body', async () => {
    const fetchMock = jest.fn(async () =>
      Promise.resolve({
        ok: true,
        json: async () => ({ gatewayTransactionId: 'txn-1' }),
      } as Response),
    );
    global.fetch = fetchMock as typeof fetch;

    await expect(
      apiPatch('/api/v1/payments/pay-ref-1', {
        gatewayTransactionId: 'txn-1',
      }),
    ).resolves.toEqual({ gatewayTransactionId: 'txn-1' });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/payments/pay-ref-1',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gatewayTransactionId: 'txn-1' }),
      },
    );
  });
});
