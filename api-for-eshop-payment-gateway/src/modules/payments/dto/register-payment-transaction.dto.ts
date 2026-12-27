import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterPaymentTransactionDto {
  @ApiProperty({
    example: '1234-1609459200-12345',
    description: 'Transaction id returned by the payment widget.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  @Matches(/^[A-Za-z0-9._-]+$/)
  gatewayTransactionId: string;
}
