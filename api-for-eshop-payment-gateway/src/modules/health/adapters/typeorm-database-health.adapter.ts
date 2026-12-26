import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { DatabaseHealthPort } from '../ports/database-health.port';

@Injectable()
export class TypeormDatabaseHealthAdapter implements DatabaseHealthPort {
  constructor(private readonly dataSource: DataSource) {}

  async ping(): Promise<void> {
    await this.dataSource.query('SELECT 1');
  }
}
