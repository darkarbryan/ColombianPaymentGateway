import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

@Entity({ name: 'delivery_config' })
export class DeliveryConfigEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
