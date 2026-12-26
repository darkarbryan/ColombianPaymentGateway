import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

@Entity({ name: 'delivery_config' })
export class DeliveryConfigEntity extends BaseEntity {
  @Column({ name: 'tax_id', type: 'uuid' })
  taxId: string;

  @Column({ name: 'city_id', type: 'uuid' })
  cityId: string;

  @Column({
    name: 'value_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  valueInCents: number;
}
