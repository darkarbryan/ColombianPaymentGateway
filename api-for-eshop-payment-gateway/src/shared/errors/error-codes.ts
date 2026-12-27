export const errorCodes = {
  serviceUnavailable: 'SERVICE_UNAVAILABLE',
  paymentProviderUnavailable: 'PAYMENT_PROVIDER_UNAVAILABLE',
  validationError: 'VALIDATION_ERROR',
  notFound: 'NOT_FOUND',
  invalidCity: 'INVALID_CITY',
  unsupportedCharge: 'UNSUPPORTED_CHARGE',
  insufficientStock: 'INSUFFICIENT_STOCK',
  orderRequestConflict: 'ORDER_REQUEST_CONFLICT',
  paymentTransactionConflict: 'PAYMENT_TRANSACTION_CONFLICT',
  rateLimitExceeded: 'RATE_LIMIT_EXCEEDED',
  internalError: 'INTERNAL_ERROR',
} as const;

export const clientMessages = {
  serviceUnavailable: 'El servicio no está disponible. Intenta más tarde.',
  paymentProviderUnavailable:
    'El proveedor de pagos no está disponible. Intenta más tarde.',
  validationError: 'Revisa los datos enviados.',
  notFound: 'No encontramos lo que buscas.',
  invalidCity: 'La ciudad de entrega no es válida.',
  unsupportedCharge: 'No pudimos calcular el total. Intenta más tarde.',
  insufficientStock: 'No hay unidades suficientes para completar la compra.',
  orderRequestConflict: 'Esta solicitud de compra ya existe con otros datos.',
  paymentTransactionConflict:
    'Esta transacción de pago no se puede asociar a la compra.',
  rateLimitExceeded: 'Hay demasiadas solicitudes. Espera un momento e intenta de nuevo.',
  internalError: 'No pudimos completar la operación. Intenta más tarde.',
} as const;
