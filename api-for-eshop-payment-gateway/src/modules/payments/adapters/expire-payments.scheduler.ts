import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ExpirePaymentsService } from '../services/expire-payments.service';

@Injectable()
export class ExpirePaymentsScheduler {
  constructor(private readonly expirePaymentsService: ExpirePaymentsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  execute(): Promise<void> {
    return this.expirePaymentsService.executeDue();
  }
}
