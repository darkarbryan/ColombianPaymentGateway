import type { Charge } from '../services/calculate-quote';

export const quoteReaderPort = 'QuoteReaderPort';

export type QuoteProduct = {
  id: string;
  name: string;
  priceInCents: number;
  currency: string;
};

export type QuoteCity = {
  id: string;
  name: string;
  departmentName: string;
};

export interface QuoteReaderPort {
  findActiveProduct(productId: string): Promise<QuoteProduct | null>;
  findActiveCity(query: {
    cityId?: string;
    cityDaneCode?: string;
  }): Promise<QuoteCity | null>;
  listActiveCharges(): Promise<Charge[]>;
  findActiveDeliveryFee(
    cityId: string,
    deliveryTaxId: string,
  ): Promise<number | null>;
  findActiveDeliveryTaxId(): Promise<string | null>;
}
