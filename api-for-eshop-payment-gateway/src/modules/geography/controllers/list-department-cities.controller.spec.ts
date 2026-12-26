import { jest } from '@jest/globals';
import { ListDepartmentCitiesController } from './list-department-cities.controller';

describe('ListDepartmentCitiesController', () => {
  it('delegates the department id to the cities service', async () => {
    const cities = [{ id: 'city-1', daneCode: '05001', name: 'Medellín' }];
    const service = { execute: jest.fn().mockResolvedValue(cities) };
    const controller = new ListDepartmentCitiesController(service as never);

    await expect(controller.execute('dep-1')).resolves.toEqual(cities);
    expect(service.execute).toHaveBeenCalledWith('dep-1');
  });
});
