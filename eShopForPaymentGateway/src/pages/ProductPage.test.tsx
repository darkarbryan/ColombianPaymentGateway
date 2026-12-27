import { jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { checkoutReducer } from '../features/checkout/checkout-slice';
import { geographyReducer } from '../features/checkout/geography-slice';
import { quoteReducer } from '../features/checkout/quote-slice';
import { healthMessages } from '../features/health/health-messages';
import { healthReducer } from '../features/health/health-slice';
import { productsReducer } from '../features/products/products-slice';
import { ProductPage } from './ProductPage';

const product = {
  id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  name: 'Auriculares inalámbricos',
  description: 'Auriculares Bluetooth con estuche de carga.',
  priceInCents: 11900000,
  currency: 'COP',
  imageUrl: 'https://images.example/headphones.jpg',
  availableStock: 20,
};

function renderProduct(availableStock = 20) {
  const store = configureStore({
    reducer: {
      health: healthReducer,
      products: productsReducer,
      checkout: checkoutReducer,
      geography: geographyReducer,
      quote: quoteReducer,
    },
  });

  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/products/')) {
      return {
        ok: true,
        json: async () => ({ ...product, availableStock }),
      } as Response;
    }
    if (url.includes('/api/v1/departments')) {
      return {
        ok: true,
        json: async () => [],
      } as Response;
    }
    return {
      ok: true,
      json: async () => ({ status: 'ok' }),
    } as Response;
  }) as typeof fetch;

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[`/products/${product.id}`]}>
        <Routes>
          <Route path="/products/:productId" element={<ProductPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );

  return store;
}

describe('ProductPage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('renders the seed product and lets the shopper choose a quantity', async () => {
    const user = userEvent.setup({ delay: null });
    renderProduct();

    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.getByText('20 disponibles')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: product.name })).toHaveAttribute(
      'src',
      product.imageUrl,
    );

    await user.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    expect(screen.getByText('2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Disminuir cantidad' }));
    expect(screen.getByText('1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));

    expect(
      await screen.findByRole('button', { name: 'Pagar con tarjeta de crédito' }),
    ).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Datos de entrega' }),
    ).toBeInTheDocument();
  });

  it('blocks payment when the product has no stock', async () => {
    renderProduct(0);

    expect(await screen.findByText('Sin unidades disponibles')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad' }),
    ).toBeDisabled();
  });

  it('shows a persistent error toast and disables payment when the API health check fails', async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/products/')) {
        return {
          ok: true,
          json: async () => product,
        } as Response;
      }
      return {
        ok: false,
        status: 503,
        json: async () => ({
          code: 'SERVICE_UNAVAILABLE',
          message: healthMessages.serviceUnavailable,
          correlationId: 'corr-1',
        }),
      } as Response;
    }) as typeof fetch;

    const store = configureStore({
      reducer: {
        health: healthReducer,
        products: productsReducer,
        checkout: checkoutReducer,
        geography: geographyReducer,
        quote: quoteReducer,
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[`/products/${product.id}`]}>
          <Routes>
            <Route path="/products/:productId" element={<ProductPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      healthMessages.serviceUnavailable,
    );
    expect(
      screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }),
    ).toBeDisabled();
  });

  it('shows a persistent warning toast and disables payment when the provider health check fails', async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/products/')) {
        return {
          ok: true,
          json: async () => product,
        } as Response;
      }
      if (url.includes('/api/v1/health/payment-gateway')) {
        return {
          ok: false,
          status: 503,
          json: async () => ({
            code: 'PAYMENT_PROVIDER_UNAVAILABLE',
            message: healthMessages.providerUnavailable,
            correlationId: 'corr-2',
          }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ({ status: 'ok' }),
      } as Response;
    }) as typeof fetch;

    const store = configureStore({
      reducer: {
        health: healthReducer,
        products: productsReducer,
        checkout: checkoutReducer,
        geography: geographyReducer,
        quote: quoteReducer,
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[`/products/${product.id}`]}>
          <Routes>
            <Route path="/products/:productId" element={<ProductPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      healthMessages.providerUnavailable,
    );
    expect(
      screen.getByRole('button', { name: 'Pagar con tarjeta de crédito' }),
    ).toBeDisabled();
  });

  it('shows a safe message when the product cannot be loaded', async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/products/')) {
        return {
          ok: false,
          status: 404,
          json: async () => ({
            code: 'NOT_FOUND',
            message: 'No encontramos lo que buscas.',
            correlationId: 'corr-3',
          }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ({ status: 'ok' }),
      } as Response;
    }) as typeof fetch;

    const store = configureStore({
      reducer: {
        health: healthReducer,
        products: productsReducer,
        checkout: checkoutReducer,
        geography: geographyReducer,
        quote: quoteReducer,
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[`/products/${product.id}`]}>
          <Routes>
            <Route path="/products/:productId" element={<ProductPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(
      await screen.findByText('No encontramos lo que buscas.'),
    ).toBeInTheDocument();
  });
});
