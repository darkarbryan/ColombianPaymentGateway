import { emptyDeliveryDetails } from './checkout-types';
import { normalizeDelivery, validateDelivery } from './delivery-validation';

const validDetails = {
  ...emptyDeliveryDetails,
  fullName: 'Ana Perez',
  email: 'ana@example.com',
  phoneNumber: '3001234567',
  legalIdType: 'CC' as const,
  legalId: '123456789',
  recipientName: 'Ana Perez',
  addressLine1: 'Calle 1 # 2-3',
  departmentId: 'department-1',
  cityId: 'city-1',
};

describe('validateDelivery', () => {
  it('accepts a complete delivery form', () => {
    expect(validateDelivery(validDetails)).toEqual({});
  });

  it('rejects a missing email, a short phone and an oversized complement', () => {
    const errors = validateDelivery({
      ...validDetails,
      email: ' ',
      phoneNumber: '3001234567',
      legalIdType: 'XX' as typeof validDetails.legalIdType,
      addressLine2: 'x'.repeat(181),
    });

    expect(errors.email).toBe('Este campo es obligatorio.');
    expect(errors.legalIdType).toBe('Elige un tipo de documento.');
    expect(errors.addressLine2).toBe('Usa máximo 180 caracteres.');
  });

  it('rejects markup in a name and a document with symbols', () => {
    const errors = validateDelivery({
      ...validDetails,
      fullName: '<script>Ana</script>',
      legalId: '12 34',
    });

    expect(errors.fullName).toBe('Quita los caracteres no permitidos.');
    expect(errors.legalId).toBe(
      'Ingresa un documento de 4 a 40 letras, números o guiones.',
    );
  });

  it('rejects empty required fields and an invalid email', () => {
    const errors = validateDelivery({
      ...emptyDeliveryDetails,
      email: 'correo',
      phoneNumber: '12',
    });

    expect(errors.fullName).toBe('Este campo es obligatorio.');
    expect(errors.email).toBe('Ingresa un correo válido.');
    expect(errors.phoneNumber).toBe('Ingresa un teléfono de 7 a 15 dígitos.');
    expect(errors.legalId).toBe('Este campo es obligatorio.');
    expect(errors.recipientName).toBe('Este campo es obligatorio.');
    expect(errors.addressLine1).toBe('Este campo es obligatorio.');
    expect(errors.departmentId).toBe('Elige un departamento.');
    expect(errors.cityId).toBe('Elige una ciudad.');
  });
});

describe('normalizeDelivery', () => {
  it('trims values and lowercases the email', () => {
    expect(
      normalizeDelivery({
        ...validDetails,
        fullName: '  Ana Perez ',
        email: ' Ana@Example.com ',
        addressLine2: ' Apto 4 ',
      }),
    ).toMatchObject({
      fullName: 'Ana Perez',
      email: 'ana@example.com',
      addressLine2: 'Apto 4',
    });
  });
});
