import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import type { CityView } from '../ports/geography-reader.port';
import { ListDepartmentCitiesService } from '../services/list-department-cities.service';

@ApiTags('geography')
@Controller('departments')
export class ListDepartmentCitiesController {
  constructor(
    private readonly listDepartmentCitiesService: ListDepartmentCitiesService,
  ) {}

  @Get(':departmentId/cities')
  @ApiOperation({ summary: 'List active cities of a department' })
  @ApiParam({
    name: 'departmentId',
    example: 'b2486a6c-904c-467a-bd74-d3556c0711a5',
  })
  @ApiOkResponse({
    schema: {
      example: [
        {
          id: '87692436-593e-4f31-874a-6a86591aa1ca',
          daneCode: '11001',
          name: 'Bogotá D.C.',
        },
      ],
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  execute(
    @Param('departmentId', new ParseUUIDPipe()) departmentId: string,
  ): Promise<CityView[]> {
    return this.listDepartmentCitiesService.execute(departmentId);
  }
}
