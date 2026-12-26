import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import {
  databaseHealthPort,
  type DatabaseHealthPort,
} from '../ports/database-health.port';

@Injectable()
export class GetHealthService {
  constructor(
    @Inject(databaseHealthPort)
    private readonly databaseHealth: DatabaseHealthPort,
  ) {}

  async execute(): Promise<{ status: 'ok' }> {
    try {
      await this.databaseHealth.ping();
      return { status: 'ok' };
    } catch (error) {
      throw new AppError(
        errorCodes.serviceUnavailable,
        clientMessages.serviceUnavailable,
        503,
        error instanceof Error ? error.message : 'Database health check failed',
      );
    }
  }
}
