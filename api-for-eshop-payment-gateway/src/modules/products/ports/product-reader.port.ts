export const productReaderPort = 'ProductReaderPort';

export type ProductView = {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  currency: string;
  imageUrl: string;
  availableStock: number;
};

export interface ProductReaderPort {
  findActiveById(productId: string): Promise<ProductView | null>;
}
