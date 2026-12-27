import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import {
  GetPaymentService,
  type PaymentView,
} from '../services/get-payment.service';

@ApiTags('payments')
@Controller('payments')
export class GetPaymentController {
  constructor(private readonly getPaymentService: GetPaymentService) {}

  @Get(':reference')
  @ApiOperation({
    summary: 'Get payment status',
    description:
      'Returns the stored status. While the payment is PENDING, the backend also asks the Pasarela de pagos colombiana for the real result.',
  })
  @ApiParam({ name: 'reference', example: 'pay-ref-1' })
  @ApiOkResponse({
    schema: {
      example: {
        reference: 'pay-ref-1',
        status: 'PENDING',
        statusMessage: null,
        amountInCents: 12878500,
        currency: 'COP',
      },
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  execute(@Param('reference') reference: string): Promise<PaymentView> {
    return this.getPaymentService.execute(reference);
  }
}
