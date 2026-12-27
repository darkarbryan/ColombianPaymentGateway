import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, LessThanOrEqual, QueryFailedError } from 'typeorm';
import {
  DeliveryEntity,
  DeliveryStatus,
} from '../../../checkout/adapters/persistence/delivery.entity';
import { OrderDetailEntity } from '../../../checkout/adapters/persistence/order-detail.entity';
import {
  OrderEntity,
  OrderStatus,
} from '../../../checkout/adapters/persistence/order.entity';
import {
  PaymentTransactionConflictError,
  type FinalizePaymentInput,
  type PaymentStorePort,
  type StoredPayment,
} from '../../ports/payment-store.port';
import { PaymentEntity, PaymentStatus } from './payment.entity';

@Injectable()
export class TypeormPaymentStoreAdapter implements PaymentStorePort {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findByReference(reference: string): Promise<StoredPayment | null> {
    const payment = await this.dataSource.getRepository(PaymentEntity).findOne({
      where: { reference, isActive: true },
    });
    return payment ? toStoredPayment(payment) : null;
  }

  async findDuePending(cutoff: Date): Promise<StoredPayment[]> {
    const payments = await this.dataSource.getRepository(PaymentEntity).find({
      where: {
        status: PaymentStatus.pending,
        isActive: true,
        expiresAt: LessThanOrEqual(cutoff),
      },
      order: { expiresAt: 'ASC' },
    });
    return payments.map(toStoredPayment);
  }

  async saveGatewayTransactionId(
    paymentId: string,
    gatewayTransactionId: string,
  ): Promise<StoredPayment> {
    const repository = this.dataSource.getRepository(PaymentEntity);
    const payment = await repository.findOne({
      where: { id: paymentId, isActive: true },
    });
    if (!payment) {
      throw new Error('Payment was not found while saving the transaction id');
    }
    if (
      payment.gatewayTransactionId &&
      payment.gatewayTransactionId !== gatewayTransactionId
    ) {
      throw new PaymentTransactionConflictError(
        'Payment already has a different gateway transaction id',
      );
    }

    const owner = await repository.findOne({
      where: { gatewayTransactionId, isActive: true },
    });
    if (owner && owner.id !== paymentId) {
      throw new PaymentTransactionConflictError(
        'Gateway transaction id already belongs to another payment',
      );
    }

    if (payment.gatewayTransactionId === gatewayTransactionId) {
      return toStoredPayment(payment);
    }

    try {
      payment.gatewayTransactionId = gatewayTransactionId;
      return toStoredPayment(await repository.save(payment));
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new PaymentTransactionConflictError(
          'Gateway transaction id already belongs to another payment',
        );
      }
      throw error;
    }
  }

  async finalize(input: FinalizePaymentInput): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const updated = await manager.query(
        `UPDATE payment
         SET status = $1,
             status_message = $2,
             payment_method_type = $3,
             finalized_at = $4,
             updated_at = now()
         WHERE id = $5
           AND status = $6
           AND is_active = true
         RETURNING id`,
        [
          input.status,
          input.statusMessage,
          input.paymentMethodType,
          input.finalizedAt,
          input.paymentId,
          PaymentStatus.pending,
        ],
      );
      if (affectedRows(updated) !== 1) {
        return false;
      }

      const approved = input.status === PaymentStatus.approved;
      const orderStatus = approved
        ? OrderStatus.paid
        : input.status === PaymentStatus.expired
          ? OrderStatus.expired
          : OrderStatus.failed;
      await manager.getRepository(OrderEntity).update(
        { id: input.orderId },
        { status: orderStatus },
      );
      await manager.getRepository(DeliveryEntity).update(
        { orderId: input.orderId },
        { status: approved ? DeliveryStatus.assigned : DeliveryStatus.cancelled },
      );

      const details = await manager.getRepository(OrderDetailEntity).find({
        where: { orderId: input.orderId, isActive: true },
      });
      const movements = [...details].sort((left, right) =>
        left.productId.localeCompare(right.productId),
      );

      for (const detail of movements) {
        const stockUpdate = approved
          ? `UPDATE product_stock
             SET reserved_stock = reserved_stock - $1,
                 updated_at = now()
             WHERE product_id = $2
               AND is_active = true
               AND reserved_stock >= $1
             RETURNING id`
          : `UPDATE product_stock
             SET available_stock = available_stock + $1,
                 reserved_stock = reserved_stock - $1,
                 updated_at = now()
             WHERE product_id = $2
               AND is_active = true
               AND reserved_stock >= $1
             RETURNING id`;
        const stockResult = await manager.query(stockUpdate, [
          detail.quantity,
          detail.productId,
        ]);
        if (affectedRows(stockResult) !== 1) {
          throw new Error(
            `Stock movement failed for product ${detail.productId}`,
          );
        }
      }

      return true;
    });
  }
}

function toStoredPayment(payment: PaymentEntity): StoredPayment {
  return {
    id: payment.id,
    orderId: payment.orderId,
    reference: payment.reference,
    gatewayTransactionId: payment.gatewayTransactionId,
    amountInCents: payment.amountInCents,
    currency: payment.currency.trim(),
    status: payment.status,
    statusMessage: payment.statusMessage,
    expiresAt: payment.expiresAt,
  };
}

function affectedRows(result: unknown): number {
  if (
    Array.isArray(result) &&
    result.length === 2 &&
    Array.isArray(result[0]) &&
    typeof result[1] === 'number'
  ) {
    return result[1];
  }
  return Array.isArray(result) ? result.length : 0;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error as QueryFailedError & { driverError?: { code?: string } }).driverError
      ?.code === '23505'
  );
}
