import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetHealthService } from '../services/get-health.service';

@ApiTags('health')
@Controller('health')
export class GetHealthController {
  constructor(private readonly getHealthService: GetHealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and database health' })
  @ApiOkResponse({
    schema: { example: { status: 'ok' } },
  })
  execute(): Promise<{ status: 'ok' }> {
    return this.getHealthService.execute();
  }
}
