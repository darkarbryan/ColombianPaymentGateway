import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../shared/persistence/base.entity';
import { bigintTransformer } from '../../../../shared/persistence/bigint.transformer';

export enum DeliveryStatus {
  pending = 'PENDING',
  assigned = 'ASSIGNED',
  shipped = 'SHIPPED',
  delivered = 'DELIVERED',
  cancelled = 'CANCELLED',
}

@Entity({ name: 'delivery' })
export class DeliveryEntity extends BaseEntity {
  @Column({ name: 'order_id', type: 'uuid', unique: true })
  orderId: string;

  @Column({ name: 'city_id', type: 'uuid' })
  cityId: string;

  @Column({ name: 'city_name', type: 'varchar', length: 120 })
  cityName: string;

  @Column({ name: 'department_name', type: 'varchar', length: 120 })
  departmentName: string;

  @Column({ name: 'recipient_name', type: 'varchar', length: 160 })
  recipientName: string;

  @Column({ name: 'address_line_1', type: 'varchar', length: 180 })
  addressLine1: string;

  @Column({
    name: 'address_line_2',
    type: 'varchar',
    length: 180,
    nullable: true,
  })
  addressLine2: string | null;

  @Column({ name: 'phone_number', type: 'varchar', length: 30 })
  phoneNumber: string;

  @Column({
    name: 'delivery_fee_in_cents',
    type: 'bigint',
    transformer: bigintTransformer,
  })
  deliveryFeeInCents: number;

  @Column({ type: 'varchar', length: 20 })
  status: DeliveryStatus;
}
