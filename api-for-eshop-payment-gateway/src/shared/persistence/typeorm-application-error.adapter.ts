import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApplicationErrorEntity } from './application-error.entity';
import type {
  ApplicationErrorPort,
  ApplicationErrorRecord,
} from './application-error.port';

@Injectable()
export class TypeormApplicationErrorAdapter implements ApplicationErrorPort {
  constructor(
    @InjectRepository(ApplicationErrorEntity)
    private readonly repository: Repository<ApplicationErrorEntity>,
  ) {}

  async save(record: ApplicationErrorRecord): Promise<void> {
    await this.repository.insert({
      correlationId: record.correlationId,
      operation: record.operation,
      internalCode: record.internalCode,
      message: record.message,
      detail: record.detail,
      paymentReference: record.paymentReference ?? null,
    });
  }
}
