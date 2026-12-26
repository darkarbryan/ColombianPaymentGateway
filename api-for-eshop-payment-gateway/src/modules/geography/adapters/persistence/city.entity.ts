import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'city' })
export class CityEntity extends BaseEntity {
  @Column({ name: 'department_id', type: 'uuid' })
  departmentId: string;

  @Column({ name: 'dane_code', type: 'char', length: 5, unique: true })
  daneCode: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;
}
