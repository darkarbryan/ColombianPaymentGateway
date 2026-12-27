import { Body, Controller, Param, Patch } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import { RegisterPaymentTransactionDto } from '../dto/register-payment-transaction.dto';
import {
  RegisterPaymentTransactionService,
  type RegisteredPaymentView,
} from '../services/register-payment-transaction.service';

@ApiTags('payments')
@Controller('payments')
export class RegisterPaymentTransactionController {
  constructor(
    private readonly registerPaymentTransactionService: RegisterPaymentTransactionService,
  ) {}

  @Patch(':reference')
  @ApiOperation({
    summary: 'Register the widget transaction id',
  })
  @ApiParam({ name: 'reference', example: 'pay-ref-1' })
  @ApiOkResponse({
    schema: {
      example: {
        reference: 'pay-ref-1',
        gatewayTransactionId: '1234-1609459200-12345',
        status: 'PENDING',
      },
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  @ApiResponse({ status: 409, type: ApiErrorResponse })
  execute(
    @Param('reference') reference: string,
    @Body() body: RegisterPaymentTransactionDto,
  ): Promise<RegisteredPaymentView> {
    return this.registerPaymentTransactionService.execute(reference, body);
  }
}
