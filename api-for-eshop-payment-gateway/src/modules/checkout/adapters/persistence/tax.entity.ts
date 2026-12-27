import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';
import { ChargeValueType } from '../../charge-codes';

export { ChargeValueType as TaxValueType };

@Entity({ name: 'taxes' })
export class TaxEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 40, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'value_type', type: 'varchar', length: 20 })
  valueType: ChargeValueType;

  @Column({
    name: 'default_value',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  defaultValue: number;

  @Column({ type: 'char', length: 3, nullable: true })
  currency: string | null;
}
