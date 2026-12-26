import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError } from '../errors/app-error';
import { clientMessages, errorCodes } from '../errors/error-codes';
import type { RequestWithCorrelation } from './correlation.middleware';

type ErrorBody = {
  code: string;
  message: string;
  correlationId: string;
};

/** Maps every exception to a client-safe response. */
@Catch()
export class FriendlyExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithCorrelation>();
    const response = context.getResponse<Response>();
    const correlationId = request.correlationId ?? 'unknown';
    const mapped = this.mapException(exception);

    console.error({
      correlationId,
      technicalMessage: mapped.technicalMessage,
    });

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
