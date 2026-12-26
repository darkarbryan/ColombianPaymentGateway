import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

@Entity({ name: 'order_detail' })
export class OrderDetailEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'product_name', type: 'varchar', length: 160 })
  productName: string;

  @Column({
    name: 'unit_price_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  unitPriceInCents: number;

  @Column({
    name: 'subtotal_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  subtotalInCents: number;

  @Column({ name: 'tax_rate', type: 'integer' })
  taxRate: number;

  @Column({
    name: 'tax_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  taxInCents: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
