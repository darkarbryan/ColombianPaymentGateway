import { readDatabaseSsl } from './database-ssl';

describe('readDatabaseSsl', () => {
  it('keeps local connections without TLS', () => {
    expect(
      readDatabaseSsl('postgres://eshop:eshop@localhost:5433/eshop', undefined),
    ).toBe(false);
  });

  it('enables TLS when the deploy flag or the connection string asks for it', () => {
    expect(
      readDatabaseSsl('postgres://eshop:eshop@localhost:5433/eshop', 'true'),
    ).toEqual({ rejectUnauthorized: false });
    expect(
      readDatabaseSsl(
        'postgres://eshop:eshop@db.example/eshop?sslmode=require',
        undefined,
      ),
    ).toEqual({ rejectUnauthorized: false });
  });
});
