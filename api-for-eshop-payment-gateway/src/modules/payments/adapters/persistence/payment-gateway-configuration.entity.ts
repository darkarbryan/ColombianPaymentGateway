import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'payment_gateway_configuration' })
export class PaymentGatewayConfigurationEntity extends BaseEntity {
  @Column({ name: 'payment_gateway_id', type: 'uuid' })
  paymentGatewayId: string;

  @Column({
    name: 'transaction_time_alive_seconds',
    type: 'integer',
    default: 600,
  })
  transactionTimeAliveSeconds: number;
}
