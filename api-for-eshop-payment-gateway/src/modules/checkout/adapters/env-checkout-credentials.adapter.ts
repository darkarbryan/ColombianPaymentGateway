import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CheckoutCredentialsPort } from '../ports/checkout-credentials.port';

@Injectable()
export class EnvCheckoutCredentialsAdapter implements CheckoutCredentialsPort {
  constructor(private readonly configService: ConfigService) {}

  publicKey(): string {
    return this.configService.getOrThrow<string>('PAYMENT_GATEWAY_PUBLIC_KEY');
  }

  integritySecret(): string {
    return this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_INTEGRITY_SECRET',
    );
  }
}
