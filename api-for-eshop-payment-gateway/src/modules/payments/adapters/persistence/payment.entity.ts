import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

export enum PaymentStatus {
  pending = 'PENDING',
  approved = 'APPROVED',
  declined = 'DECLINED',
  voided = 'VOIDED',
  error = 'ERROR',
  expired = 'EXPIRED',
}

@Entity({ name: 'payment' })
export class PaymentEntity extends BaseEntity {
  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @Column({ name: 'payment_gateway_configuration_id', type: 'uuid' })
  paymentGatewayConfigurationId: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  reference: string;

  @Column({
    name: 'gateway_transaction_id',
    type: 'varchar',
    length: 80,
    nullable: true,
    unique: true,
  })
  gatewayTransactionId: string | null;

  @Column({
    name: 'amount_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  amountInCents: number;

  @Column({ type: 'char', length: 3 })
  currency: string;

  @Column({ type: 'varchar', length: 20 })
  status: PaymentStatus;

  @Column({ name: 'status_message', type: 'text', nullable: true })
  statusMessage: string | null;

  @Column({
    name: 'payment_method_type',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  paymentMethodType: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'finalized_at', type: 'timestamptz', nullable: true })
  finalizedAt: Date | null;
}
