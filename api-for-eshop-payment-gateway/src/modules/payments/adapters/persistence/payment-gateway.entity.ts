import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'payment_gateway' })
export class PaymentGatewayEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 120, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;
}
