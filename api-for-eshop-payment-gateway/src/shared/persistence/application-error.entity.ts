import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'application_error' })
export class ApplicationErrorEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
