import { Injectable } from '@nestjs/common';
import type { PaymentClockPort } from '../ports/clock.port';

@Injectable()
export class PaymentSystemClockAdapter implements PaymentClockPort {
  now(): Date {
    return new Date();
  }
}
