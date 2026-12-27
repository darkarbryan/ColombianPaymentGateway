import { readEnv } from '../config/env';

export type ApiErrorBody = {
  code: string;
  message: string;
  correlationId: string;
};

export class ApiClientError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiClientError';
    this.status = status;
    this.body = body;
  }
}

const fallbackMessage = 'No pudimos completar la operación. Intenta más tarde.';

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const { apiUrl } = readEnv();
  let response: Response;

  try {
    response = await fetch(`${apiUrl}${path}`, init);
  } catch {
    throw new ApiClientError(0, {
      code: 'SERVICE_UNAVAILABLE',
      message: 'El servicio no está disponible. Intenta más tarde.',
      correlationId: 'unknown',
    });
  }

  if (!response.ok) {
    const body = await readErrorBody(response);
    throw new ApiClientError(response.status, body);
  }

  return (await response.json()) as T;
}

/** Calls the backend and returns only client-safe error messages. */
export async function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path);
}

/** Posts JSON to the backend and returns only client-safe error messages. */
export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** Patches JSON on the backend and returns only client-safe error messages. */
export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function readErrorBody(response: Response): Promise<ApiErrorBody> {
  try {
    const body = (await response.json()) as Partial<ApiErrorBody>;
    if (body.message && body.code && body.correlationId) {
      return {
        code: body.code,
        message: body.message,
        correlationId: body.correlationId,
      };
    }
  } catch {
    // The backend response was not a safe error body.
  }

  return {
    code: 'INTERNAL_ERROR',
    message: fallbackMessage,
    correlationId: 'unknown',
  };
}
