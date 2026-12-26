import { jest } from '@jest/globals';
import { TypeormDatabaseHealthAdapter } from './typeorm-database-health.adapter';

describe('TypeormDatabaseHealthAdapter', () => {
  it('pings the database with a simple query', async () => {
    const dataSource = { query: jest.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const adapter = new TypeormDatabaseHealthAdapter(dataSource as never);

    await adapter.ping();

    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
  });
});
