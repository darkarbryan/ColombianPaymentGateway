import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';

@Entity({ name: 'category' })
export class CategoryEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 120, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;
}
