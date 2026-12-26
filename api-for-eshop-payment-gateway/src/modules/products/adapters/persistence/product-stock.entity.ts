import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'product_stock' })
export class ProductStockEntity extends BaseEntity {
  @Column({ name: 'product_id', type: 'uuid', unique: true })
  productId: string;

  @Column({ name: 'available_stock', type: 'integer' })
  availableStock: number;

  @Column({ name: 'reserved_stock', type: 'integer', default: 0 })
  reservedStock: number;
}
