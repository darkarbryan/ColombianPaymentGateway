import { Inject, Injectable } from '@nestjs/common';
import {
  applicationErrorPort,
  type ApplicationErrorPort,
  type ApplicationErrorRecord,
} from '../persistence/application-error.port';

const secretKeys = [
  'PAYMENT_GATEWAY_PRIVATE_KEY',
  'PAYMENT_GATEWAY_INTEGRITY_SECRET',
  'PAYMENT_GATEWAY_EVENTS_SECRET',
  'DATABASE_URL',
] as const;

/** Persists a technical failure without exposing it to the client. */
@Injectable()
export class RecordApplicationErrorService {
  constructor(
    @Inject(applicationErrorPort)
    private readonly applicationErrors: ApplicationErrorPort,
  ) {}

  async execute(record: ApplicationErrorRecord): Promise<void> {
    try {
      await this.applicationErrors.save({
        ...record,
        message: redact(record.message).slice(0, 1000),
        detail: redact(record.detail).slice(0, 4000),
        paymentReference: record.paymentReference ?? null,
      });
    } catch (error) {
      console.error({
        correlationId: record.correlationId,
        technicalMessage:
          error instanceof Error ? error.message : 'Could not store application error',
      });
    }
  }
}

function redact(value: string): string {
  return secretKeys.reduce((current, key) => {
    const secret = process.env[key];
    if (!secret) {
      return current;
    }
    return current.split(secret).join('[redacted]');
  }, value);
}
