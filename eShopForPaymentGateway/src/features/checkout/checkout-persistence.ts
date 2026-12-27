import { CheckoutStep } from './checkout-step';
import {
  checkoutInitialState,
  type CheckoutState,
} from './checkout-slice';
import {
  legalIdTypes,
  type DeliveryDetails,
  type LegalIdType,
} from './checkout-types';

export const checkoutStorageKey = 'checkoutProgress';

const forbiddenKeys = [
  'cardNumber',
  'card',
  'cvv',
  'cvc',
  'pan',
  'expiry',
  'expirationDate',
];

const deliveryFields: Array<keyof DeliveryDetails> = [
  'fullName',
  'email',
  'phoneNumber',
  'legalIdType',
  'legalId',
  'recipientName',
  'addressLine1',
  'addressLine2',
  'departmentId',
  'cityId',
];

/** Reads persisted checkout progress, ignoring card data and invalid payloads. */
export function loadCheckoutProgress(): CheckoutState {
  try {
    const raw = window.localStorage.getItem(checkoutStorageKey);
    if (!raw) {
      return checkoutInitialState;
    }
    return parseCheckoutProgress(JSON.parse(raw)) ?? checkoutInitialState;
  } catch {
    return checkoutInitialState;
  }
}

/** Writes only the checkout fields allowed by D-005. Never stores card data. */
export function saveCheckoutProgress(state: CheckoutState): void {
  try {
    if (isEmptyCheckout(state)) {
      window.localStorage.removeItem(checkoutStorageKey);
      return;
    }
    window.localStorage.setItem(
      checkoutStorageKey,
      JSON.stringify(toPersistedCheckout(state)),
    );
  } catch {
    // Storage can be unavailable in private mode. The in-memory checkout still works.
  }
}

function toPersistedCheckout(state: CheckoutState): CheckoutState {
  return {
    step: state.step,
    productId: state.productId,
    quantity: state.quantity,
    delivery: state.delivery,
    orderRequestKey: state.orderRequestKey,
    paymentReference: state.paymentReference,
  };
}

function parseCheckoutProgress(value: unknown): CheckoutState | null {
  if (!isRecord(value) || hasForbiddenKeys(value)) {
    return null;
  }
  if (!isCheckoutStep(value.step)) {
    return null;
  }
  if (!isNullableString(value.productId)) {
    return null;
  }
  if (!isPositiveInteger(value.quantity)) {
    return null;
  }
  if (!isNullableString(value.orderRequestKey)) {
    return null;
  }
  if (!isNullableString(value.paymentReference)) {
    return null;
  }
  const delivery = parseDelivery(value.delivery);
  if (delivery === undefined) {
    return null;
  }
  if (value.step === CheckoutStep.summary && delivery === null) {
    return null;
  }
  if (
    (value.step === CheckoutStep.delivery ||
      value.step === CheckoutStep.summary) &&
    value.productId === null
  ) {
    return null;
  }

  return {
    step: value.step,
    productId: value.productId,
    quantity: value.quantity,
    delivery,
    orderRequestKey: value.orderRequestKey,
    paymentReference: value.paymentReference,
  };
}

function parseDelivery(value: unknown): DeliveryDetails | null | undefined {
  if (value === null) {
    return null;
  }
  if (!isRecord(value) || hasForbiddenKeys(value)) {
    return undefined;
  }
  for (const field of deliveryFields) {
    if (typeof value[field] !== 'string') {
      return undefined;
    }
  }
  if (!isLegalIdType(value.legalIdType)) {
    return undefined;
  }
  return {
    fullName: value.fullName as string,
    email: value.email as string,
    phoneNumber: value.phoneNumber as string,
    legalIdType: value.legalIdType,
    legalId: value.legalId as string,
    recipientName: value.recipientName as string,
    addressLine1: value.addressLine1 as string,
    addressLine2: value.addressLine2 as string,
    departmentId: value.departmentId as string,
    cityId: value.cityId as string,
  };
}

function isEmptyCheckout(state: CheckoutState): boolean {
  return (
    state.step === CheckoutStep.product &&
    state.productId === null &&
    state.quantity === 1 &&
    state.delivery === null &&
    state.orderRequestKey === null &&
    state.paymentReference === null
  );
}

function hasForbiddenKeys(value: Record<string, unknown>): boolean {
  return forbiddenKeys.some((key) => key in value);
}

function isCheckoutStep(value: unknown): value is CheckoutStep {
  return (
    value === CheckoutStep.product ||
    value === CheckoutStep.delivery ||
    value === CheckoutStep.summary
  );
}

function isLegalIdType(value: unknown): value is LegalIdType {
  return legalIdTypes.includes(value as LegalIdType);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
