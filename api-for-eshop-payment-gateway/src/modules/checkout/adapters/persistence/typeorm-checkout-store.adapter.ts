import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';
import { PaymentGatewayConfigurationEntity } from '../../../payments/adapters/persistence/payment-gateway-configuration.entity';
import {
  PaymentEntity,
  PaymentStatus,
} from '../../../payments/adapters/persistence/payment.entity';
import {
  DuplicateOrderRequestError,
  InsufficientStockError,
  type CheckoutStorePort,
  type CreateStoredCheckout,
  type StoredCheckout,
} from '../../ports/checkout-store.port';
import { CustomerEntity } from './customer.entity';
import { DeliveryEntity, DeliveryStatus } from './delivery.entity';
import { OrderDetailEntity } from './order-detail.entity';
import { OrderEntity, OrderStatus } from './order.entity';

@Injectable()
export class TypeormCheckoutStoreAdapter implements CheckoutStorePort {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async findByOrderRequestKey(
    orderRequestKey: string,
  ): Promise<StoredCheckout | null> {
    const order = await this.dataSource.getRepository(OrderEntity).findOne({
      where: { orderRequestKey, isActive: true },
    });
    if (!order) {
      return null;
    }

    const [customer, details, delivery, payment] = await Promise.all([
      this.dataSource.getRepository(CustomerEntity).findOne({
        where: { id: order.customerId },
      }),
      this.dataSource.getRepository(OrderDetailEntity).find({
        where: { orderId: order.id, isActive: true },
      }),
      this.dataSource.getRepository(DeliveryEntity).findOne({
        where: { orderId: order.id, isActive: true },
      }),
      this.dataSource.getRepository(PaymentEntity).findOne({
        where: { orderId: order.id, isActive: true },
        order: { createdAt: 'DESC' },
      }),
    ]);

    if (!customer || !delivery || !payment || details.length === 0) {
      return null;
    }

    return {
      orderRequestKey: order.orderRequestKey,
      customer: {
        fullName: customer.fullName,
        email: customer.email,
        phoneNumber: customer.phoneNumber,
        legalIdType: customer.legalIdType,
        legalId: customer.legalId,
      },
      items: details.map((detail) => ({
        productId: detail.productId,
        productName: detail.productName,
        quantity: detail.quantity,
        unitPriceInCents: detail.unitPriceInCents,
        subtotalInCents: detail.subtotalInCents,
        taxRate: detail.taxRate,
        taxInCents: detail.taxInCents,
      })),
      delivery: {
        cityId: delivery.cityId,
        cityName: delivery.cityName,
        departmentName: delivery.departmentName,
        recipientName: delivery.recipientName,
        addressLine1: delivery.addressLine1,
        addressLine2: delivery.addressLine2,
        phoneNumber: delivery.phoneNumber,
        deliveryFeeInCents: delivery.deliveryFeeInCents,
      },
      payment: {
        reference: payment.reference,
        amountInCents: payment.amountInCents,
        currency: payment.currency.trim(),
        taxInCents: order.taxInCents,
        expiresAt: payment.expiresAt,
      },
    };
  }

  async findActiveGatewayConfiguration(): Promise<{
    id: string;
    transactionTimeAliveSeconds: number;
  } | null> {
    const configuration = await this.dataSource
      .getRepository(PaymentGatewayConfigurationEntity)
      .findOne({ where: { isActive: true } });
    if (!configuration) {
      return null;
    }
    return {
      id: configuration.id,
      transactionTimeAliveSeconds: configuration.transactionTimeAliveSeconds,
    };
  }

  async create(input: CreateStoredCheckout): Promise<StoredCheckout> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const customerRows = (await manager.query(
          `INSERT INTO customer (
             full_name, email, phone_number, legal_id_type, legal_id, is_active
           ) VALUES ($1, $2, $3, $4, $5, true)
           ON CONFLICT (email) DO UPDATE
           SET full_name = EXCLUDED.full_name,
               phone_number = EXCLUDED.phone_number,
               legal_id_type = EXCLUDED.legal_id_type,
               legal_id = EXCLUDED.legal_id,
               is_active = true,
               updated_at = now()
           RETURNING id`,
          [
            input.customer.fullName,
            input.customer.email,
            input.customer.phoneNumber,
            input.customer.legalIdType,
            input.customer.legalId,
          ],
        )) as Array<{ id: string }>;

        const order = await manager.getRepository(OrderEntity).save({
          customerId: customerRows[0].id,
          orderRequestKey: input.orderRequestKey,
          status: OrderStatus.pendingPayment,
          currency: input.currency,
          subtotalInCents: input.subtotalInCents,
          baseFeeInCents: input.baseFeeInCents,
          deliveryFeeInCents: input.delivery.deliveryFeeInCents,
          taxRate: input.taxRate,
          taxInCents: input.taxInCents,
          totalInCents: input.totalInCents,
        });

        await manager.getRepository(OrderDetailEntity).save(
          input.items.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            productName: item.productName,
            unitPriceInCents: item.unitPriceInCents,
            subtotalInCents: item.subtotalInCents,
            taxRate: item.taxRate,
            taxInCents: item.taxInCents,
          })),
        );

        await manager.getRepository(DeliveryEntity).save({
          orderId: order.id,
          cityId: input.delivery.cityId,
          cityName: input.delivery.cityName,
          departmentName: input.delivery.departmentName,
          recipientName: input.delivery.recipientName,
          addressLine1: input.delivery.addressLine1,
          addressLine2: input.delivery.addressLine2,
          phoneNumber: input.delivery.phoneNumber,
          deliveryFeeInCents: input.delivery.deliveryFeeInCents,
          status: DeliveryStatus.pending,
        });

        await manager.getRepository(PaymentEntity).save({
          orderId: order.id,
          paymentGatewayConfigurationId: input.paymentGatewayConfigurationId,
          reference: input.reference,
          gatewayTransactionId: null,
          amountInCents: input.totalInCents,
          currency: input.currency,
          status: PaymentStatus.pending,
          statusMessage: null,
          paymentMethodType: null,
          expiresAt: input.expiresAt,
          finalizedAt: null,
        });

        const reservations = [...input.items].sort((left, right) =>
          left.productId.localeCompare(right.productId),
        );
        for (const item of reservations) {
          const updated = await manager.query(
            `UPDATE product_stock
             SET available_stock = available_stock - $1,
                 reserved_stock = reserved_stock + $1,
                 updated_at = now()
             WHERE product_id = $2
               AND is_active = true
               AND available_stock >= $1
             RETURNING id`,
            [item.quantity, item.productId],
          );
          if (affectedRows(updated) !== 1) {
            throw new InsufficientStockError(item.productId);
          }
        }
      });
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        throw error;
      }
      if (isUniqueViolation(error)) {
        throw new DuplicateOrderRequestError();
      }
      throw error;
    }

    const stored = await this.findByOrderRequestKey(input.orderRequestKey);
    if (!stored) {
      throw new Error('Checkout was not stored');
    }
    return stored;
  }
}

/** TypeORM returns UPDATE results as [rows, affectedCount]. */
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
