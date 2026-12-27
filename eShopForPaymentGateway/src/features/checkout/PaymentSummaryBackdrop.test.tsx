import { jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { checkoutReducer, saveDelivery, startDelivery } from './checkout-slice';
import { emptyDeliveryDetails } from './checkout-types';
import { PaymentSummaryBackdrop } from './PaymentSummaryBackdrop';
import { quoteReducer } from './quote-slice';

const quote = {
  currency: 'COP',
  subtotalInCents: 11900000,
  taxRate: 1900,
  taxInCents: 1900000,
  baseFeeInCents: 178500,
  deliveryFeeInCents: 800000,
  totalInCents: 12878500,
};

function renderSummary(fetchImpl: typeof fetch) {
  const store = configureStore({
    reducer: {
      checkout: checkoutReducer,
      quote: quoteReducer,
    },
  });
  store.dispatch(
    startDelivery({
      productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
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
      departmentId: 'department-1',
      cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
    }),
  );
  global.fetch = fetchImpl;

  render(
    <Provider store={store}>
      <MemoryRouter>
        <PaymentSummaryBackdrop />
      </MemoryRouter>
    </Provider>,
  );
}

describe('PaymentSummaryBackdrop', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('shows the breakdown returned by the quote', async () => {
    renderSummary(
      jest.fn(async () =>
        Promise.resolve({
          ok: true,
          json: async () => quote,
        } as Response),
      ) as typeof fetch,
    );

    expect(
      await screen.findByRole('heading', { name: 'Resumen de pago' }),
    ).toBeInTheDocument();
    const summary = await screen.findByRole('dialog', { name: 'Resumen de pago' });
    expect(summary).toHaveTextContent('Subtotal (IVA incluido)');
    expect(summary).toHaveTextContent('119.000');
    expect(summary).toHaveTextContent('IVA');
    expect(summary).toHaveTextContent('19.000');
    expect(summary).toHaveTextContent('Tarifa base');
    expect(summary).toHaveTextContent('1.785');
    expect(summary).toHaveTextContent('Tarifa de envío');
    expect(summary).toHaveTextContent('8.000');
    expect(summary).toHaveTextContent('Total');
    expect(summary).toHaveTextContent('128.785');
    expect(screen.getByRole('button', { name: 'Pagar' })).toBeEnabled();
  });

  it('shows the quote error and does not allow payment', async () => {
    renderSummary(
      jest.fn(async () =>
        Promise.resolve({
          ok: false,
          status: 422,
          json: async () => ({
            code: 'INVALID_CITY',
            message: 'La ciudad de entrega no es válida.',
            correlationId: 'corr-quote',
          }),
        } as Response),
      ) as typeof fetch,
    );

    expect(
      await screen.findByText('La ciudad de entrega no es válida.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pagar' })).toBeDisabled();
    expect(screen.queryByText('Total')).not.toBeInTheDocument();
  });
});
