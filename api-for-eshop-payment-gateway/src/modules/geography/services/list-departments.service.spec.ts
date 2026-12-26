import { jest } from '@jest/globals';
import { ListDepartmentsService } from './list-departments.service';

describe('ListDepartmentsService', () => {
  it('returns the active departments', async () => {
    const departments = [
      { id: 'dep-1', daneCode: '11', name: 'Bogotá D.C.' },
    ];
    const service = new ListDepartmentsService({
      listActiveDepartments: jest.fn().mockResolvedValue(departments),
    } as never);

    await expect(service.execute()).resolves.toEqual(departments);
  });
});
