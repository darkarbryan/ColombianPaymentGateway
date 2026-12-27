import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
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
  @ApiParam({
    name: 'reference',
    example: '402388bf-e1f3-43ff-8234-8260d5d0b674',
  })
  @ApiOkResponse({
    schema: {
      example: {
        reference: '402388bf-e1f3-43ff-8234-8260d5d0b674',
        status: 'PENDING',
        statusMessage: null,
        amountInCents: 12878500,
        currency: 'COP',
      },
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  execute(
    @Param('reference', new ParseUUIDPipe()) reference: string,
  ): Promise<PaymentView> {
    return this.getPaymentService.execute(reference);
  }
}
