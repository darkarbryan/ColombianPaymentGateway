import { Controller, Get } from '@nestjs/common';
import { GetHealthService } from '../services/get-health.service';

@Controller('health')
export class GetHealthController {
  constructor(private readonly getHealthService: GetHealthService) {}

  @Get()
  execute(): Promise<{ status: 'ok' }> {
    return this.getHealthService.execute();
  }
}
