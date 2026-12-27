import { jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createAppStore } from '../../app/store';
import { ProductPage } from '../../pages/ProductPage';
import { ResultPage } from '../../pages/ResultPage';
import { PaymentStatus } from '../transactions/payment-status';
import { CheckoutResume } from './CheckoutResume';
import {
  rememberCheckout,
  resetCheckout,
  saveDelivery,
  saveDeliveryDraft,
  setQuantity,
  startDelivery,
} from './checkout-slice';
import { CheckoutStep } from './checkout-step';
import { emptyDeliveryDetails } from './checkout-types';

const product = {
  id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  name: 'Auriculares inalámbricos',
  description: 'Auriculares Bluetooth con estuche de carga.',
  priceInCents: 11900000,
  currency: 'COP',
  imageUrl: 'https://images.example/headphones.jpg',
  availableStock: 20,
};

const delivery = {
  ...emptyDeliveryDetails,
  fullName: 'Ana Perez',
  email: 'ana@example.com',
  phoneNumber: '3001234567',
  legalId: '123456789',
  recipientName: 'Ana Perez',
  addressLine1: 'Calle 1 # 2-3',
  departmentId: '11111111-1111-4111-8111-111111111111',
  cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
};

function mockFetch(paymentStatus: PaymentStatus = PaymentStatus.pending) {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/products/')) {
      return { ok: true, json: async () => product } as Response;
    }
    if (url.endsWith('/cities')) {
      return {
        ok: true,
        json: async () => [
          {
            id: '87692436-593e-4f31-874a-6a86591aa1ca',
            daneCode: '11001',
            name: 'Bogotá, D.C.',
          },
        ],
      } as Response;
    }
    if (url.includes('/api/v1/departments')) {
      return {
        ok: true,
        json: async () => [
          {
            id: '11111111-1111-4111-8111-111111111111',
            daneCode: '11',
            name: 'Bogotá, D.C.',
          },
        ],
      } as Response;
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
    if (url.includes('/api/v1/payments/')) {
      return {
        ok: true,
        json: async () => ({
          reference: 'pay-ref-1',
          status: paymentStatus,
          statusMessage: null,
          amountInCents: 12878500,
          currency: 'COP',
        }),
      } as Response;
    }
    return { ok: true, json: async () => ({ status: 'ok' }) } as Response;
  }) as typeof fetch;
}

function renderRestoredApp(paymentStatus?: PaymentStatus) {
  mockFetch(paymentStatus);
  const store = createAppStore({ persistCheckout: true });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[`/products/${product.id}`]}>
        <CheckoutResume />
        <Routes>
          <Route path="/products/:productId" element={<ProductPage />} />
          <Route path="/payments/:reference" element={<ResultPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return store;
}

describe('checkout recovery', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    window.localStorage.clear();
  });

  it('restores the delivery modal after a refresh', async () => {
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(startDelivery({ productId: product.id, quantity: 2 }));
    store.dispatch(saveDeliveryDraft({ ...delivery, cityId: '' }));

    renderRestoredApp();

    expect(
      await screen.findByRole('heading', { name: 'Datos de entrega' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana Perez');
    expect(screen.getByLabelText('Correo')).toHaveValue('ana@example.com');
  });

  it('restores the payment summary after a refresh', async () => {
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(startDelivery({ productId: product.id, quantity: 1 }));
    store.dispatch(saveDelivery(delivery));

    renderRestoredApp();

    const summary = await screen.findByRole('dialog', {
      name: 'Resumen de pago',
    });
    expect(summary).toHaveTextContent('128.785');
  });

  it('returns to a pending payment and resumes status polling after a refresh', async () => {
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(startDelivery({ productId: product.id, quantity: 1 }));
    store.dispatch(saveDelivery(delivery));
    store.dispatch(
      rememberCheckout({
        orderRequestKey: 'order-key-1',
        paymentReference: 'pay-ref-1',
      }),
    );

    renderRestoredApp(PaymentStatus.pending);

    expect(
      await screen.findByRole('heading', { name: 'Resultado del pago' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Estamos confirmando el pago.'),
    ).toBeInTheDocument();
    expect(
      (global.fetch as jest.Mock).mock.calls.some(([url]) =>
        String(url).includes('/api/v1/payments/pay-ref-1'),
      ),
    ).toBe(true);
  });

  it('stays on the product page after returning from an approved payment', async () => {
    const user = userEvent.setup({ delay: null });
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(startDelivery({ productId: product.id, quantity: 1 }));
    store.dispatch(saveDelivery(delivery));
    store.dispatch(
      rememberCheckout({
        orderRequestKey: 'order-key-1',
        paymentReference: 'pay-ref-1',
      }),
    );

    renderRestoredApp(PaymentStatus.approved);

    expect(await screen.findByText('Pago aprobado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Volver al producto' }));

    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Resultado del pago' }),
    ).not.toBeInTheDocument();
    expect(window.localStorage.getItem('checkoutProgress')).toBeNull();
  });

  it('does not leave the summary when a payment reference is stored during checkout', async () => {
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(startDelivery({ productId: product.id, quantity: 1 }));
    store.dispatch(saveDelivery(delivery));

    const restored = renderRestoredApp();

    expect(
      await screen.findByRole('dialog', { name: 'Resumen de pago' }),
    ).toBeInTheDocument();

    restored.dispatch(
      rememberCheckout({
        orderRequestKey: 'order-key-1',
        paymentReference: 'pay-ref-1',
      }),
    );

    expect(
      screen.getByRole('dialog', { name: 'Resumen de pago' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Resultado del pago' }),
    ).not.toBeInTheDocument();
    restored.dispatch(resetCheckout());
  });

  it('restores the chosen quantity on the product page', async () => {
    const store = createAppStore({ persistCheckout: true });
    store.dispatch(setQuantity(3));

    const restored = renderRestoredApp();

    expect(
      await screen.findByRole('heading', { name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(restored.getState().checkout.step).toBe(CheckoutStep.product);
  });
});
