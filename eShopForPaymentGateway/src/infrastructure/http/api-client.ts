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

/** Calls the backend and returns only client-safe error messages. */
export async function apiGet<T>(path: string): Promise<T> {
  const { apiUrl } = readEnv();
  let response: Response;

  try {
    response = await fetch(`${apiUrl}${path}`);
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
