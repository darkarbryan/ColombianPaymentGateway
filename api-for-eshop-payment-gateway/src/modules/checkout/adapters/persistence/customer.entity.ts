import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'customer' })
export class CustomerEntity extends BaseEntity {
  @Column({ name: 'full_name', type: 'varchar', length: 160 })
  fullName: string;

  @Column({ type: 'varchar', length: 180, unique: true })
  email: string;

  @Column({ name: 'phone_number', type: 'varchar', length: 30 })
  phoneNumber: string;

  @Column({ name: 'legal_id_type', type: 'varchar', length: 20 })
  legalIdType: string;

  @Column({ name: 'legal_id', type: 'varchar', length: 40 })
  legalId: string;
}
