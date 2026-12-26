import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

@Entity({ name: 'order_detail' })
export class OrderDetailEntity extends BaseEntity {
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
}
