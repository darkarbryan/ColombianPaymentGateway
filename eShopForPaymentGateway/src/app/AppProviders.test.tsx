import { render, screen } from '@testing-library/react';
import { AppProviders } from './AppProviders';

describe('AppProviders', () => {
  it('renders the product route', async () => {
    global.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/products/')) {
        return {
          ok: true,
          json: async () => ({
            id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
            name: 'Auriculares inalámbricos',
            description: 'Auriculares Bluetooth',
            priceInCents: 11900000,
            currency: 'COP',
            imageUrl: 'https://images.example/headphones.jpg',
            availableStock: 20,
          }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ({ status: 'ok' }),
      } as Response;
    }) as typeof fetch;

    render(<AppProviders />);

    expect(
      await screen.findByRole('heading', { name: 'Auriculares inalámbricos' }),
    ).toBeInTheDocument();
  });
});
