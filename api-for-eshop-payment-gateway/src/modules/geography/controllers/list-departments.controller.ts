import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DepartmentView } from '../ports/geography-reader.port';
import { ListDepartmentsService } from '../services/list-departments.service';

@ApiTags('geography')
@Controller('departments')
export class ListDepartmentsController {
  constructor(
    private readonly listDepartmentsService: ListDepartmentsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active departments with DANE codes' })
  @ApiOkResponse({
    schema: {
      example: [
        {
          id: 'b2486a6c-904c-467a-bd74-d3556c0711a5',
          daneCode: '11',
          name: 'Bogotá D.C.',
        },
      ],
    },
  })
  execute(): Promise<DepartmentView[]> {
    return this.listDepartmentsService.execute();
  }
}
