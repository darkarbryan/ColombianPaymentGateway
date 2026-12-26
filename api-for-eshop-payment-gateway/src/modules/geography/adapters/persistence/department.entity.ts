import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'department' })
export class DepartmentEntity extends BaseEntity {
  @Column({ name: 'dane_code', type: 'char', length: 2, unique: true })
  daneCode: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;
}
