export const checkoutStorePort = 'CheckoutStorePort';

export class InsufficientStockError extends Error {
  constructor(readonly productId: string) {
    super(`Insufficient stock for product ${productId}`);
    this.name = 'InsufficientStockError';
  }
}

export class DuplicateOrderRequestError extends Error {
  constructor() {
    super('Order request key already exists');
    this.name = 'DuplicateOrderRequestError';
  }
}

export type StoredCheckoutCustomer = {
  fullName: string;
  email: string;
  phoneNumber: string;
  legalIdType: string;
  legalId: string;
};

export type StoredCheckoutItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceInCents: number;
  subtotalInCents: number;
  taxRate: number;
  taxInCents: number;
};

export type StoredCheckoutDelivery = {
  cityId: string;
  cityName: string;
  departmentName: string;
  recipientName: string;
  addressLine1: string;
  addressLine2: string | null;
  phoneNumber: string;
  deliveryFeeInCents: number;
};

export type StoredCheckout = {
  orderRequestKey: string;
  customer: StoredCheckoutCustomer;
  items: StoredCheckoutItem[];
  delivery: StoredCheckoutDelivery;
  payment: {
    reference: string;
    amountInCents: number;
    currency: string;
    taxInCents: number;
    expiresAt: Date;
  };
};

export type CreateStoredCheckout = {
  orderRequestKey: string;
  customer: StoredCheckoutCustomer;
  items: StoredCheckoutItem[];
  delivery: StoredCheckoutDelivery;
  currency: string;
  subtotalInCents: number;
  baseFeeInCents: number;
  taxRate: number;
  taxInCents: number;
  totalInCents: number;
  reference: string;
  paymentGatewayConfigurationId: string;
  expiresAt: Date;
};

export interface CheckoutStorePort {
  findByOrderRequestKey(orderRequestKey: string): Promise<StoredCheckout | null>;
  findActiveGatewayConfiguration(): Promise<{
    id: string;
    transactionTimeAliveSeconds: number;
  } | null>;
  create(input: CreateStoredCheckout): Promise<StoredCheckout>;
}
