import { jest } from '@jest/globals';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { AppError } from '../errors/app-error';
import { clientMessages, errorCodes } from '../errors/error-codes';
import { FriendlyExceptionFilter } from './friendly-exception.filter';

describe('FriendlyExceptionFilter', () => {
  const filter = new FriendlyExceptionFilter();

  async function run(exception: unknown) {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ correlationId: 'corr-1' }),
        getResponse: () => ({ status }),
      }),
    };

    await filter.catch(exception, host as never);
    return { status, json };
  }

  it('returns the safe message of an application error', async () => {
    const { status, json } = await run(
      new AppError(
        errorCodes.serviceUnavailable,
        clientMessages.serviceUnavailable,
        503,
        'connect ECONNREFUSED',
      ),
    );

    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.serviceUnavailable,
      message: clientMessages.serviceUnavailable,
      correlationId: 'corr-1',
    });
  });

  it('hides technical details of an unexpected error', async () => {
    const { status, json } = await run(new Error('relation payment does not exist'));

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'corr-1',
    });
    expect(JSON.stringify(json.mock.calls[0][0])).not.toContain(
      'relation payment does not exist',
    );
  });

  it('maps a rate limit response to a friendly message', async () => {
    const { status, json } = await run(
      new HttpException('ThrottlerException: Too Many Requests', HttpStatus.TOO_MANY_REQUESTS),
    );

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.rateLimitExceeded,
      message: clientMessages.rateLimitExceeded,
      correlationId: 'corr-1',
    });
  });

  it('maps a validation error to a friendly message', async () => {
    const { status, json } = await run(new BadRequestException('quantity must be positive'));

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.validationError,
      message: clientMessages.validationError,
      correlationId: 'corr-1',
    });
  });

  it('keeps a not found response without technical details', async () => {
    const { status, json } = await run(
      new HttpException('Cannot GET /secret', HttpStatus.NOT_FOUND),
    );

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.notFound,
      message: clientMessages.notFound,
      correlationId: 'corr-1',
    });
  });

  it('keeps other client errors without technical details', async () => {
    const { status, json } = await run(
      new HttpException('forbidden detail', HttpStatus.FORBIDDEN),
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.validationError,
      message: clientMessages.validationError,
      correlationId: 'corr-1',
    });
  });

  it('hides details of server http exceptions', async () => {
    const { json } = await run(
      new HttpException('secret provider body', HttpStatus.BAD_GATEWAY),
    );

    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'corr-1',
    });
  });

  it('stores the technical failure without returning it', async () => {
    const execute = jest.fn(async () => undefined);
    const filterWithStore = new FriendlyExceptionFilter({
      execute,
    } as never);
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({
          correlationId: 'corr-9',
          method: 'GET',
          originalUrl: '/api/v1/health',
        }),
        getResponse: () => ({ status }),
      }),
    };

    await filterWithStore.catch(new Error('connect ECONNREFUSED'), host as never);

    expect(execute).toHaveBeenCalledWith({
      correlationId: 'corr-9',
      operation: 'GET /api/v1/health',
      internalCode: errorCodes.internalError,
      message: 'connect ECONNREFUSED',
      detail: expect.stringContaining('connect ECONNREFUSED'),
    });
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'corr-9',
    });
  });

  it('does not store client validation failures', async () => {
    const execute = jest.fn(async () => undefined);
    const filterWithStore = new FriendlyExceptionFilter({
      execute,
    } as never);
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({
          correlationId: 'corr-8',
          method: 'POST',
          originalUrl: '/api/v1/checkouts',
        }),
        getResponse: () => ({ status }),
      }),
    };

    await filterWithStore.catch(
      new BadRequestException('quantity must be positive'),
      host as never,
    );

    expect(execute).not.toHaveBeenCalled();
  });

  it('uses a fallback correlation id and message for unknown failures', async () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({}),
        getResponse: () => ({ status }),
      }),
    };

    await filter.catch('boom', host as never);

    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'unknown',
    });
  });
});
