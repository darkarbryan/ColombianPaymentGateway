import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

@Entity({ name: 'product' })
export class ProductEntity extends BaseEntity {
  @Column({ name: 'category_id', type: 'uuid' })
  categoryId: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    name: 'price_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  priceInCents: number;

  @Column({ type: 'char', length: 3 })
  currency: string;

  @Column({ name: 'image_url', type: 'text' })
  imageUrl: string;
}
