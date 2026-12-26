import { Inject, Injectable } from '@nestjs/common';
import {
  geographyReaderPort,
  type DepartmentView,
  type GeographyReaderPort,
} from '../ports/geography-reader.port';

@Injectable()
export class ListDepartmentsService {
  constructor(
    @Inject(geographyReaderPort)
    private readonly geography: GeographyReaderPort,
  ) {}

  execute(): Promise<DepartmentView[]> {
    return this.geography.listActiveDepartments();
  }
}
