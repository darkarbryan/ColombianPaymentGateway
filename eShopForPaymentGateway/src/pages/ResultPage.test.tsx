import { jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  CheckoutStep,
  checkoutReducer,
  startDelivery,
} from '../features/checkout/checkout-slice';
import { PaymentStatus } from '../features/transactions/payment-status';
import { ResultPage } from './ResultPage';

function renderResult(status: PaymentStatus, statusMessage: string | null) {
  const store = configureStore({
    reducer: { checkout: checkoutReducer },
  });
  store.dispatch(
    startDelivery({
      productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
      quantity: 1,
    }),
  );

  global.fetch = jest.fn(async () =>
    Promise.resolve({
      ok: true,
      json: async () => ({
        reference: 'pay-ref-1',
        status,
        statusMessage,
        amountInCents: 12878500,
        currency: 'COP',
      }),
    } as Response),
  ) as typeof fetch;

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/payments/pay-ref-1']}>
        <Routes>
          <Route path="/payments/:reference" element={<ResultPage />} />
          <Route
            path="/products/:productId"
            element={<h1>Auriculares inalámbricos</h1>}
          />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );

  return store;
}

describe('ResultPage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('shows an approved payment and returns to the product', async () => {
    const user = userEvent.setup();
    const store = renderResult(PaymentStatus.approved, null);

    expect(await screen.findByText('Pago aprobado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Volver al producto' }));
    expect(
      await screen.findByRole('heading', { name: 'Auriculares inalámbricos' }),
    ).toBeInTheDocument();
    expect(store.getState().checkout.step).toBe(CheckoutStep.product);
  });

  it('shows a declined payment and its reason', async () => {
    renderResult(PaymentStatus.declined, 'Fondos insuficientes');

    expect(await screen.findByText('Pago rechazado')).toBeInTheDocument();
    expect(screen.getByText('Fondos insuficientes')).toBeInTheDocument();
  });

  it('shows a payment error and its reason', async () => {
    renderResult(PaymentStatus.error, 'Error de procesamiento');

    expect(await screen.findByText('El pago tuvo un error')).toBeInTheDocument();
    expect(screen.getByText('Error de procesamiento')).toBeInTheDocument();
  });
});
