export const legalIdTypes = ['CC', 'CE', 'NIT', 'PP', 'TI', 'PPT'] as const;

export type LegalIdType = (typeof legalIdTypes)[number];

export type DeliveryDetails = {
  fullName: string;
  email: string;
  phoneNumber: string;
  legalIdType: LegalIdType;
  legalId: string;
  recipientName: string;
  addressLine1: string;
  addressLine2: string;
  departmentId: string;
  cityId: string;
};

export type DepartmentOption = {
  id: string;
  daneCode: string;
  name: string;
};

export type CityOption = {
  id: string;
  daneCode: string;
  name: string;
};

export const emptyDeliveryDetails: DeliveryDetails = {
  fullName: '',
  email: '',
  phoneNumber: '',
  legalIdType: 'CC',
  legalId: '',
  recipientName: '',
  addressLine1: '',
  addressLine2: '',
  departmentId: '',
  cityId: '',
};
