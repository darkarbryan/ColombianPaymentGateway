import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError } from '../errors/app-error';
import { clientMessages, errorCodes } from '../errors/error-codes';
import { RecordApplicationErrorService } from '../errors/record-application-error.service';
import type { RequestWithCorrelation } from './correlation.middleware';

type ErrorBody = {
  code: string;
  message: string;
  correlationId: string;
};

/** Maps every exception to a client-safe response and stores the technical failure. */
@Catch()
export class FriendlyExceptionFilter implements ExceptionFilter {
  constructor(
    @Optional()
    private readonly recordApplicationError?: RecordApplicationErrorService,
  ) {}

  async catch(exception: unknown, host: ArgumentsHost): Promise<void> {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithCorrelation>();
    const response = context.getResponse<Response>();
    const correlationId = request.correlationId ?? 'unknown';
    const mapped = this.mapException(exception);

    console.error({
      correlationId,
      technicalMessage: mapped.technicalMessage,
    });

    if (this.recordApplicationError && mapped.statusCode >= 500) {
      await this.recordApplicationError.execute({
        correlationId,
        operation: `${request.method ?? 'UNKNOWN'} ${request.originalUrl ?? request.url ?? ''}`.trim(),
        internalCode: mapped.code,
        message: mapped.technicalMessage,
        detail: exception instanceof Error ? exception.stack ?? exception.message : String(exception),
      });
    }

    const body: ErrorBody = {
      code: mapped.code,
      message: mapped.clientMessage,
      correlationId,
    };
    response.status(mapped.statusCode).json(body);
  }

  private mapException(exception: unknown): {
    code: string;
    clientMessage: string;
    statusCode: number;
    technicalMessage: string;
  } {
    if (exception instanceof AppError) {
      return {
        code: exception.code,
        clientMessage: exception.clientMessage,
        statusCode: exception.statusCode,
        technicalMessage: exception.technicalMessage,
      };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      if (statusCode === HttpStatus.BAD_REQUEST) {
        return {
          code: errorCodes.validationError,
          clientMessage: clientMessages.validationError,
          statusCode,
          technicalMessage: exception.message,
        };
      }
      if (statusCode === HttpStatus.NOT_FOUND) {
        return {
          code: errorCodes.notFound,
          clientMessage: clientMessages.notFound,
          statusCode,
          technicalMessage: exception.message,
        };
      }
      if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
        return {
          code: errorCodes.rateLimitExceeded,
          clientMessage: clientMessages.rateLimitExceeded,
          statusCode,
          technicalMessage: exception.message,
        };
      }
      if (statusCode < HttpStatus.INTERNAL_SERVER_ERROR) {
        return {
          code: errorCodes.validationError,
          clientMessage: clientMessages.validationError,
          statusCode,
          technicalMessage: exception.message,
        };
      }
      return {
        code: errorCodes.internalError,
        clientMessage: clientMessages.internalError,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        technicalMessage: exception.message,
      };
    }

    return {
      code: errorCodes.internalError,
      clientMessage: clientMessages.internalError,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      technicalMessage:
        exception instanceof Error ? exception.message : 'Unknown error',
    };
  }
}
