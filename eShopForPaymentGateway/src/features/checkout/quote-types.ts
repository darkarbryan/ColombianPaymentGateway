export type QuoteBreakdown = {
  currency: string;
  subtotalInCents: number;
  taxRate: number;
  taxInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
};

export type QuoteRequest = {
  items: { productId: string; quantity: number }[];
  cityId: string;
};
