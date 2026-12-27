import { Controller, Get, Param } from '@nestjs/common';
import {
  GetPaymentService,
  type PaymentView,
} from '../services/get-payment.service';

@Controller('payments')
export class GetPaymentController {
  constructor(private readonly getPaymentService: GetPaymentService) {}

  @Get(':reference')
  execute(@Param('reference') reference: string): Promise<PaymentView> {
    return this.getPaymentService.execute(reference);
  }
}
