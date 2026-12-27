import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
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
  @ApiParam({
    name: 'reference',
    example: '402388bf-e1f3-43ff-8234-8260d5d0b674',
  })
  @ApiOkResponse({
    schema: {
      example: {
        reference: '402388bf-e1f3-43ff-8234-8260d5d0b674',
        gatewayTransactionId: '1234-1609459200-12345',
        status: 'PENDING',
      },
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  @ApiResponse({ status: 409, type: ApiErrorResponse })
  execute(
    @Param('reference', new ParseUUIDPipe()) reference: string,
    @Body() body: RegisterPaymentTransactionDto,
  ): Promise<RegisteredPaymentView> {
    return this.registerPaymentTransactionService.execute(reference, body);
  }
}
