import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import type { AppDispatch, RootState } from '../app/store';
import { resetCheckout } from '../features/checkout/checkout-slice';
import { getPayment, type PaymentView } from '../features/transactions/payment-api';
import {
  isPaymentStatus,
  PaymentStatus,
  paymentStatusLabels,
} from '../features/transactions/payment-status';
import { ApiClientError } from '../infrastructure/http/api-client';

const pollMs = 2000;
const seedProductId = '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a';

export function ResultPage() {
  const { reference = '' } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const productId = useSelector(
    (state: RootState) => state.checkout.productId ?? seedProductId,
  );
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function poll() {
      try {
        const next = await getPayment(reference);
        if (cancelled) {
          return;
        }
        setPayment(next);
        setMessage('');
        if (next.status === PaymentStatus.pending) {
          timer = window.setTimeout(() => {
            void poll();
          }, pollMs);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        setMessage(
          error instanceof ApiClientError
            ? error.message
            : 'No pudimos completar la operación. Intenta más tarde.',
        );
        timer = window.setTimeout(() => {
          void poll();
        }, pollMs);
      }
    }

    void poll();
    return () => {
      cancelled = true;
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [reference]);

  const status = payment?.status ?? '';
  const label = isPaymentStatus(status)
    ? paymentStatusLabels[status]
    : 'Estamos confirmando el pago.';
  const finished = Boolean(payment && payment.status !== PaymentStatus.pending);

  return (
    <Box sx={{ minHeight: '100svh', px: 2, py: 3, maxWidth: 480, mx: 'auto' }}>
      <Typography component="h1" variant="h5">
        Resultado del pago
      </Typography>
      {!payment && !message ? (
        <CircularProgress aria-label="Consultando el pago" sx={{ mt: 2 }} />
      ) : null}
      {message ? <Typography sx={{ mt: 2 }}>{message}</Typography> : null}
      {payment ? (
        <>
          {!finished ? (
            <CircularProgress aria-label="Consultando el pago" sx={{ mt: 2 }} />
          ) : null}
          <Typography sx={{ mt: 2 }}>{label}</Typography>
          {payment.statusMessage ? (
            <Typography sx={{ mt: 1 }}>{payment.statusMessage}</Typography>
          ) : null}
        </>
      ) : null}
      {finished ? (
        <Button
          fullWidth
          variant="contained"
          sx={{ mt: 3 }}
          onClick={() => {
            dispatch(resetCheckout());
            navigate(`/products/${productId}`);
          }}
        >
          Volver al producto
        </Button>
      ) : null}
    </Box>
  );
}
