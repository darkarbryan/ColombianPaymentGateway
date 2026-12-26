import { jest } from '@jest/globals';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import { ListDepartmentCitiesService } from './list-department-cities.service';

describe('ListDepartmentCitiesService', () => {
  const cities = [{ id: 'city-1', daneCode: '11001', name: 'Bogotá D.C.' }];

  it('returns the active cities of an active department', async () => {
    const service = new ListDepartmentCitiesService({
      findActiveDepartmentById: jest.fn().mockResolvedValue({
        id: 'dep-1',
        daneCode: '11',
        name: 'Bogotá D.C.',
      }),
      listActiveCities: jest.fn().mockResolvedValue(cities),
    } as never);

    await expect(service.execute('dep-1')).resolves.toEqual(cities);
  });

  it('returns not found when the department is missing or inactive', async () => {
    const service = new ListDepartmentCitiesService({
      findActiveDepartmentById: jest.fn().mockResolvedValue(null),
      listActiveCities: jest.fn(),
    } as never);

    await expect(service.execute('dep-1')).rejects.toBeInstanceOf(AppError);
    await expect(service.execute('dep-1')).rejects.toMatchObject({
      code: errorCodes.notFound,
      clientMessage: clientMessages.notFound,
      statusCode: 404,
    });
  });
});
