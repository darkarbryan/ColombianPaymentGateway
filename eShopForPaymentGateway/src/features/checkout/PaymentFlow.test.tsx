import { jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { healthReducer } from '../health/health-slice';
import { productsReducer } from '../products/products-slice';
import {
  browserPaymentWidget,
  setPaymentWidget,
} from '../../infrastructure/widget/browser-payment-widget';
import { PaymentStatus } from '../transactions/payment-status';
import { ProductPage } from '../../pages/ProductPage';
import { ResultPage } from '../../pages/ResultPage';
import { checkoutReducer, saveDelivery, startDelivery } from './checkout-slice';
import { emptyDeliveryDetails } from './checkout-types';
import { geographyReducer } from './geography-slice';
import { quoteReducer } from './quote-slice';

const product = {
  id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  name: 'Auriculares inalámbricos',
  description: 'Auriculares Bluetooth con estuche de carga.',
  priceInCents: 11900000,
  currency: 'COP',
  imageUrl: 'https://images.example/headphones.jpg',
  availableStock: 20,
};

function renderFlow(finalStatus: PaymentStatus, statusMessage: string | null) {
  const store = configureStore({
    reducer: {
      health: healthReducer,
      products: productsReducer,
      checkout: checkoutReducer,
      geography: geographyReducer,
      quote: quoteReducer,
    },
  });
  store.dispatch(
    startDelivery({
      productId: product.id,
      quantity: 1,
    }),
  );
  store.dispatch(
    saveDelivery({
      ...emptyDeliveryDetails,
      fullName: 'Ana Perez',
      email: 'ana@example.com',
      phoneNumber: '3001234567',
      legalId: '123456789',
      recipientName: 'Ana Perez',
      addressLine1: 'Calle 1 # 2-3',
      departmentId: '11111111-1111-4111-8111-111111111111',
      cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
    }),
  );

  setPaymentWidget({
    open: async () => ({ transactionId: 'txn-1' }),
  });

  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    if (url.includes('/api/v1/products/')) {
      return { ok: true, json: async () => product } as Response;
    }
    if (url.includes('/api/v1/checkouts/quote')) {
      return {
        ok: true,
        json: async () => ({
          currency: 'COP',
          subtotalInCents: 11900000,
          taxRate: 1900,
          taxInCents: 1900000,
          baseFeeInCents: 178500,
          deliveryFeeInCents: 800000,
          totalInCents: 12878500,
        }),
      } as Response;
    }
    if (url.endsWith('/api/v1/checkouts') && method === 'POST') {
      return {
        ok: true,
        json: async () => ({
          reference: 'pay-ref-1',
          amountInCents: 12878500,
          currency: 'COP',
          integritySignature: 'sig',
          publicKey: 'pub_test',
          expiresAt: '2026-12-27T18:00:00.000Z',
          taxInCents: 1900000,
        }),
      } as Response;
    }
    if (url.includes('/api/v1/payments/') && method === 'PATCH') {
      return {
        ok: true,
        json: async () => ({
          reference: 'pay-ref-1',
          gatewayTransactionId: 'txn-1',
          status: PaymentStatus.pending,
        }),
      } as Response;
    }
    if (url.includes('/api/v1/payments/')) {
      return {
        ok: true,
        json: async () => ({
          reference: 'pay-ref-1',
          status: finalStatus,
          statusMessage,
          amountInCents: 12878500,
          currency: 'COP',
        }),
      } as Response;
    }
    return { ok: true, json: async () => ({ status: 'ok' }) } as Response;
  }) as typeof fetch;

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[`/products/${product.id}`]}>
        <Routes>
          <Route path="/products/:productId" element={<ProductPage />} />
          <Route path="/payments/:reference" element={<ResultPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
}

describe('PaymentFlow', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    setPaymentWidget(browserPaymentWidget);
  });

  it('completes an approved payment with the simulated widget', async () => {
    const user = userEvent.setup({ delay: null });
    renderFlow(PaymentStatus.approved, null);
    expect(
      await screen.findByRole('button', { name: 'Pagar' }),
    ).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Pagar' }));
    expect(await screen.findByText('Pago aprobado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Volver al producto' }));
    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
  });

  it('shows a declined payment with the simulated widget', async () => {
    const user = userEvent.setup({ delay: null });
    renderFlow(PaymentStatus.declined, 'Fondos insuficientes');
    expect(
      await screen.findByRole('button', { name: 'Pagar' }),
    ).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Pagar' }));
    expect(await screen.findByText('Pago rechazado')).toBeInTheDocument();
    expect(screen.getByText('Fondos insuficientes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Volver al producto' }));
    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
  });

  it('shows a payment error with the simulated widget', async () => {
    const user = userEvent.setup({ delay: null });
    renderFlow(PaymentStatus.error, 'Error de procesamiento');
    expect(
      await screen.findByRole('button', { name: 'Pagar' }),
    ).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Pagar' }));
    expect(await screen.findByText('El pago tuvo un error')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Volver al producto' }));
    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
  });
});
