import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'FAILED' | 'EXPIRED';

@Entity({ name: 'orders' })
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId: string;

  @Column({ name: 'order_request_key', type: 'uuid', unique: true })
  orderRequestKey: string;

  @Column({ type: 'varchar', length: 30 })
  status: OrderStatus;

  @Column({ type: 'char', length: 3 })
  currency: string;

  @Column({
    name: 'subtotal_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  subtotalInCents: number;

  @Column({
    name: 'base_fee_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  baseFeeInCents: number;

  @Column({
    name: 'delivery_fee_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  deliveryFeeInCents: number;

  @Column({ name: 'tax_rate', type: 'integer' })
  taxRate: number;

  @Column({
    name: 'tax_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  taxInCents: number;

  @Column({
    name: 'total_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  totalInCents: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
