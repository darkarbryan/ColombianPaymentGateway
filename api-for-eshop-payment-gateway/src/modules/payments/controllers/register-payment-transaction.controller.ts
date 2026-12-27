import { Body, Controller, Param, Patch } from '@nestjs/common';
import { RegisterPaymentTransactionDto } from '../dto/register-payment-transaction.dto';
import {
  RegisterPaymentTransactionService,
  type RegisteredPaymentView,
} from '../services/register-payment-transaction.service';

@Controller('payments')
export class RegisterPaymentTransactionController {
  constructor(
    private readonly registerPaymentTransactionService: RegisterPaymentTransactionService,
  ) {}

  @Patch(':reference')
  execute(
    @Param('reference') reference: string,
    @Body() body: RegisterPaymentTransactionDto,
  ): Promise<RegisteredPaymentView> {
    return this.registerPaymentTransactionService.execute(reference, body);
  }
}
