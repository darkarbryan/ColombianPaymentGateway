import {
  legalIdTypes,
  type DeliveryDetails,
  type LegalIdType,
} from './checkout-types';

export type DeliveryField = keyof DeliveryDetails;

export type DeliveryErrors = Partial<Record<DeliveryField, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\d{7,15}$/;
const legalIdPattern = /^[A-Za-z0-9-]{4,40}$/;
const unsafeTextPattern = /[<>]/;

function requiredText(value: string, maxLength: number): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Este campo es obligatorio.';
  }
  if (trimmed.length > maxLength) {
    return `Usa máximo ${maxLength} caracteres.`;
  }
  if (unsafeTextPattern.test(trimmed)) {
    return 'Quita los caracteres no permitidos.';
  }
  return null;
}

function isLegalIdType(value: string): value is LegalIdType {
  return (legalIdTypes as readonly string[]).includes(value);
}

/** Validates customer and delivery fields before the checkout can continue. */
export function validateDelivery(details: DeliveryDetails): DeliveryErrors {
  const errors: DeliveryErrors = {};

  const fullNameError = requiredText(details.fullName, 160);
  if (fullNameError) {
    errors.fullName = fullNameError;
  }

  const email = details.email.trim().toLowerCase();
  if (!email) {
    errors.email = 'Este campo es obligatorio.';
  } else if (email.length > 180 || !emailPattern.test(email)) {
    errors.email = 'Ingresa un correo válido.';
  }

  const phoneNumber = details.phoneNumber.trim();
  if (!phoneNumber) {
    errors.phoneNumber = 'Este campo es obligatorio.';
  } else if (!phonePattern.test(phoneNumber)) {
    errors.phoneNumber = 'Ingresa un teléfono de 7 a 15 dígitos.';
  }

  if (!isLegalIdType(details.legalIdType)) {
    errors.legalIdType = 'Elige un tipo de documento.';
  }

  const legalId = details.legalId.trim();
  if (!legalId) {
    errors.legalId = 'Este campo es obligatorio.';
  } else if (!legalIdPattern.test(legalId)) {
    errors.legalId = 'Ingresa un documento de 4 a 40 letras, números o guiones.';
  }

  const recipientError = requiredText(details.recipientName, 160);
  if (recipientError) {
    errors.recipientName = recipientError;
  }

  const addressError = requiredText(details.addressLine1, 180);
  if (addressError) {
    errors.addressLine1 = addressError;
  }

  if (details.addressLine2.trim().length > 180) {
    errors.addressLine2 = 'Usa máximo 180 caracteres.';
  }

  if (!details.departmentId) {
    errors.departmentId = 'Elige un departamento.';
  }

  if (!details.cityId) {
    errors.cityId = 'Elige una ciudad.';
  }

  return errors;
}

/** Returns a copy with trimmed customer and delivery values. */
export function normalizeDelivery(details: DeliveryDetails): DeliveryDetails {
  return {
    ...details,
    fullName: details.fullName.trim(),
    email: details.email.trim().toLowerCase(),
    phoneNumber: details.phoneNumber.trim(),
    legalId: details.legalId.trim(),
    recipientName: details.recipientName.trim(),
    addressLine1: details.addressLine1.trim(),
    addressLine2: details.addressLine2.trim(),
  };
}
