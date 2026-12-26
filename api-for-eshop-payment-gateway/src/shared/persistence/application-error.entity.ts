import { Column, Entity } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity({ name: 'application_error' })
export class ApplicationErrorEntity extends BaseEntity {
  @Column({ name: 'correlation_id', type: 'varchar', length: 80 })
  correlationId: string;

  @Column({ type: 'varchar', length: 160 })
  operation: string;

  @Column({ name: 'internal_code', type: 'varchar', length: 80 })
  internalCode: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'text' })
  detail: string;

  @Column({
    name: 'payment_reference',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  paymentReference: string | null;
}
