import { jest } from '@jest/globals';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { CheckoutStep, checkoutReducer, startDelivery } from './checkout-slice';
import { DeliveryFormDialog } from './DeliveryFormDialog';
import { geographyReducer } from './geography-slice';

const department = {
  id: '11111111-1111-4111-8111-111111111111',
  daneCode: '11',
  name: 'Bogotá, D.C.',
};

const city = {
  id: '87692436-593e-4f31-874a-6a86591aa1ca',
  daneCode: '11001',
  name: 'Bogotá, D.C.',
};

function renderDialog() {
  const store = configureStore({
    reducer: {
      checkout: checkoutReducer,
      geography: geographyReducer,
    },
  });
  store.dispatch(
    startDelivery({
      productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
      quantity: 1,
    }),
  );

  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/cities')) {
      return {
        ok: true,
        json: async () => [city],
      } as Response;
    }
    if (url.includes('/api/v1/departments')) {
      return {
        ok: true,
        json: async () => [department],
      } as Response;
    }
    return {
      ok: true,
      json: async () => ({ status: 'ok' }),
    } as Response;
  }) as typeof fetch;

  render(
    <Provider store={store}>
      <DeliveryFormDialog />
    </Provider>,
  );

  return store;
}

describe('DeliveryFormDialog', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('loads cities after a department is selected', async () => {
    const user = userEvent.setup({ delay: null });
    renderDialog();

    expect(
      await screen.findByRole('heading', { name: 'Datos de entrega' }),
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('Departamento'));
    await user.click(await screen.findByRole('option', { name: department.name }));

    await user.click(screen.getByLabelText('Ciudad'));
    expect(
      await screen.findByRole('option', { name: city.name }),
    ).toBeInTheDocument();
  });

  it('does not continue when the form is invalid', async () => {
    const user = userEvent.setup({ delay: null });
    const store = renderDialog();

    await screen.findByRole('heading', { name: 'Datos de entrega' });
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findAllByText('Este campo es obligatorio.')).not.toHaveLength(
      0,
    );
    expect(store.getState().checkout.step).toBe(CheckoutStep.delivery);
    expect(store.getState().checkout.delivery).toBeNull();
  });

  it('saves delivery data and opens the summary when the form is valid', async () => {
    const user = userEvent.setup({ delay: null });
    const store = renderDialog();

    await screen.findByRole('heading', { name: 'Datos de entrega' });
    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Ana Perez' },
    });
    fireEvent.change(screen.getByLabelText('Correo'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Teléfono'), {
      target: { value: '3001234567' },
    });
    fireEvent.change(screen.getByLabelText('Documento'), {
      target: { value: '123456789' },
    });
    fireEvent.change(screen.getByLabelText('Destinatario'), {
      target: { value: 'Ana Perez' },
    });
    fireEvent.change(screen.getByLabelText('Dirección'), {
      target: { value: 'Calle 1 # 2-3' },
    });

    await user.click(screen.getByLabelText('Departamento'));
    await user.click(await screen.findByRole('option', { name: department.name }));
    await user.click(screen.getByLabelText('Ciudad'));
    await user.click(await screen.findByRole('option', { name: city.name }));
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(store.getState().checkout.step).toBe(CheckoutStep.summary);
    expect(store.getState().checkout.delivery).toMatchObject({
      fullName: 'Ana Perez',
      email: 'ana@example.com',
      cityId: city.id,
      departmentId: department.id,
    });
  });

  it('returns to the product step when the dialog is cancelled', async () => {
    const user = userEvent.setup({ delay: null });
    const store = renderDialog();

    await screen.findByRole('heading', { name: 'Datos de entrega' });
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(store.getState().checkout.step).toBe(CheckoutStep.product);
  });

  it('shows a safe message when departments cannot be loaded', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: false,
        status: 503,
        json: async () => ({
          code: 'SERVICE_UNAVAILABLE',
          message: 'El servicio no está disponible. Intenta más tarde.',
          correlationId: 'corr-geo',
        }),
      } as Response),
    ) as typeof fetch;

    const store = configureStore({
      reducer: {
        checkout: checkoutReducer,
        geography: geographyReducer,
      },
    });
    store.dispatch(
      startDelivery({
        productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
        quantity: 1,
      }),
    );

    render(
      <Provider store={store}>
        <DeliveryFormDialog />
      </Provider>,
    );

    expect(
      await screen.findByText('El servicio no está disponible. Intenta más tarde.'),
    ).toBeInTheDocument();
  });
});
