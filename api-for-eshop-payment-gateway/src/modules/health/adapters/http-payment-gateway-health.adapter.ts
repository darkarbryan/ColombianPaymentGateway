import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PaymentGatewayHealthPort } from '../ports/payment-gateway-health.port';

@Injectable()
export class HttpPaymentGatewayHealthAdapter implements PaymentGatewayHealthPort {
  constructor(private readonly configService: ConfigService) {}

  async ping(): Promise<void> {
    const baseUrl = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_BASE_URL',
    );
    const path = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_MERCHANT_INFO_PATH',
    );
    const publicKey = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_PUBLIC_KEY',
    );

    const response = await fetch(`${baseUrl}${path}`, {
      method: 'GET',
      headers: { 'x-merchant-public-key': publicKey },
    });

    if (!response.ok) {
      throw new Error(`Payment gateway health failed with ${response.status}`);
    }
  }
}
