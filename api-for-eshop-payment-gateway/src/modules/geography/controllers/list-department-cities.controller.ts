import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import type { CityView } from '../ports/geography-reader.port';
import { ListDepartmentCitiesService } from '../services/list-department-cities.service';

@Controller('departments')
export class ListDepartmentCitiesController {
  constructor(
    private readonly listDepartmentCitiesService: ListDepartmentCitiesService,
  ) {}

  @Get(':departmentId/cities')
  execute(
    @Param('departmentId', new ParseUUIDPipe()) departmentId: string,
  ): Promise<CityView[]> {
    return this.listDepartmentCitiesService.execute(departmentId);
  }
}
