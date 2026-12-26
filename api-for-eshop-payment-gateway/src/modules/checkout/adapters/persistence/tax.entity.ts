import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

export type TaxValueType = 'FIXED' | 'PERCENTAGE' | 'PER_QUANTITY';

@Entity({ name: 'taxes' })
export class TaxEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 40, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'value_type', type: 'varchar', length: 20 })
  valueType: TaxValueType;

  @Column({
    name: 'default_value',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  defaultValue: number;

  @Column({ type: 'char', length: 3, nullable: true })
  currency: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
