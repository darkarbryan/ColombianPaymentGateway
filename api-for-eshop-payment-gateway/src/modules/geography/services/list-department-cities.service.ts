import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import {
  geographyReaderPort,
  type CityView,
  type GeographyReaderPort,
} from '../ports/geography-reader.port';

@Injectable()
export class ListDepartmentCitiesService {
  constructor(
    @Inject(geographyReaderPort)
    private readonly geography: GeographyReaderPort,
  ) {}

  async execute(departmentId: string): Promise<CityView[]> {
    const department =
      await this.geography.findActiveDepartmentById(departmentId);
    if (!department) {
      throw new AppError(
        errorCodes.notFound,
        clientMessages.notFound,
        404,
        `Department ${departmentId} was not found or is inactive`,
      );
    }
    return this.geography.listActiveCities(departmentId);
  }
}
