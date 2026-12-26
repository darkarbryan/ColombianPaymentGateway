import { jest } from '@jest/globals';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { AppError } from '../errors/app-error';
import { clientMessages, errorCodes } from '../errors/error-codes';
import { FriendlyExceptionFilter } from './friendly-exception.filter';

describe('FriendlyExceptionFilter', () => {
  const filter = new FriendlyExceptionFilter();

  function run(exception: unknown) {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ correlationId: 'corr-1' }),
        getResponse: () => ({ status }),
      }),
    };

    filter.catch(exception, host as never);
    return { status, json };
  }

  it('returns the safe message of an application error', () => {
    const { status, json } = run(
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

  it('hides technical details of an unexpected error', () => {
    const { status, json } = run(new Error('relation payment does not exist'));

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

  it('maps a validation error to a friendly message', () => {
    const { status, json } = run(new BadRequestException('quantity must be positive'));

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.validationError,
      message: clientMessages.validationError,
      correlationId: 'corr-1',
    });
  });

  it('keeps a not found response without technical details', () => {
    const { status, json } = run(
      new HttpException('Cannot GET /secret', HttpStatus.NOT_FOUND),
    );

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.notFound,
      message: clientMessages.notFound,
      correlationId: 'corr-1',
    });
  });

  it('keeps other client errors without technical details', () => {
    const { status, json } = run(
      new HttpException('forbidden detail', HttpStatus.FORBIDDEN),
    );

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      code: errorCodes.validationError,
      message: clientMessages.validationError,
      correlationId: 'corr-1',
    });
  });

  it('hides details of server http exceptions', () => {
    const { json } = run(
      new HttpException('secret provider body', HttpStatus.BAD_GATEWAY),
    );

    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'corr-1',
    });
  });

  it('uses a fallback correlation id and message for unknown failures', () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({}),
        getResponse: () => ({ status }),
      }),
    };

    filter.catch('boom', host as never);

    expect(json).toHaveBeenCalledWith({
      code: errorCodes.internalError,
      message: clientMessages.internalError,
      correlationId: 'unknown',
    });
  });
});
