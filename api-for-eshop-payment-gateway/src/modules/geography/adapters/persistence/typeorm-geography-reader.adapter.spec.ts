import { jest } from '@jest/globals';
import { TypeormGeographyReaderAdapter } from './typeorm-geography-reader.adapter';

describe('TypeormGeographyReaderAdapter', () => {
  it('maps active departments and trims the DANE code', async () => {
    const adapter = new TypeormGeographyReaderAdapter(
      {
        find: jest.fn().mockResolvedValue([
          { id: 'dep-1', daneCode: '11', name: 'Bogotá D.C.' },
        ]),
      } as never,
      { find: jest.fn() } as never,
    );

    await expect(adapter.listActiveDepartments()).resolves.toEqual([
      { id: 'dep-1', daneCode: '11', name: 'Bogotá D.C.' },
    ]);
  });

  it('returns an active department by id', async () => {
    const adapter = new TypeormGeographyReaderAdapter(
      {
        findOne: jest.fn().mockResolvedValue({
          id: 'dep-1',
          daneCode: '05',
          name: 'Antioquia',
        }),
      } as never,
      { find: jest.fn() } as never,
    );

    await expect(adapter.findActiveDepartmentById('dep-1')).resolves.toEqual({
      id: 'dep-1',
      daneCode: '05',
      name: 'Antioquia',
    });
  });

  it('returns null when the department is missing or inactive', async () => {
    const adapter = new TypeormGeographyReaderAdapter(
      { findOne: jest.fn().mockResolvedValue(null) } as never,
      { find: jest.fn() } as never,
    );

    await expect(adapter.findActiveDepartmentById('dep-1')).resolves.toBeNull();
  });

  it('maps active cities and trims the DANE code', async () => {
    const adapter = new TypeormGeographyReaderAdapter(
      { find: jest.fn() } as never,
      {
        find: jest.fn().mockResolvedValue([
          { id: 'city-1', daneCode: '05001', name: 'Medellín' },
        ]),
      } as never,
    );

    await expect(adapter.listActiveCities('dep-1')).resolves.toEqual([
      { id: 'city-1', daneCode: '05001', name: 'Medellín' },
    ]);
  });
});
