import { Controller, Get } from '@nestjs/common';
import type { DepartmentView } from '../ports/geography-reader.port';
import { ListDepartmentsService } from '../services/list-departments.service';

@Controller('departments')
export class ListDepartmentsController {
  constructor(
    private readonly listDepartmentsService: ListDepartmentsService,
  ) {}

  @Get()
  execute(): Promise<DepartmentView[]> {
    return this.listDepartmentsService.execute();
  }
}
