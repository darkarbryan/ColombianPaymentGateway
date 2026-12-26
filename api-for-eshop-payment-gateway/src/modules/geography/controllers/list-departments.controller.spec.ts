import { jest } from '@jest/globals';
import { ListDepartmentsController } from './list-departments.controller';

describe('ListDepartmentsController', () => {
  it('delegates to the departments service', async () => {
    const departments = [{ id: 'dep-1', daneCode: '05', name: 'Antioquia' }];
    const service = { execute: jest.fn().mockResolvedValue(departments) };
    const controller = new ListDepartmentsController(service as never);

    await expect(controller.execute()).resolves.toEqual(departments);
  });
});
