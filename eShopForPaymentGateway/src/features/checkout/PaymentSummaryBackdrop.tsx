import { useEffect } from 'react';
import {
  Backdrop,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../../app/store';
import { formatCop } from '../../shared/format-cop';
import { RequestStatus } from '../../shared/request-status';
import { CheckoutStep, startDelivery } from './checkout-slice';
import { clearQuote, loadQuote } from './quote-slice';

export function PaymentSummaryBackdrop() {
  const dispatch = useDispatch<AppDispatch>();
  const checkout = useSelector((state: RootState) => state.checkout);
  const quoteState = useSelector((state: RootState) => state.quote);
  const open = checkout.step === CheckoutStep.summary;

  useEffect(() => {
    if (!open || !checkout.productId || !checkout.delivery) {
      return;
    }
    void dispatch(
      loadQuote({
        items: [
          {
            productId: checkout.productId,
            quantity: checkout.quantity,
          },
        ],
        cityId: checkout.delivery.cityId,
      }),
    );
    return () => {
      dispatch(clearQuote());
    };
  }, [
    checkout.delivery,
    checkout.productId,
    checkout.quantity,
    dispatch,
    open,
  ]);

  const quote = quoteState.quote;
  const canPay = quoteState.status === RequestStatus.ready && quote !== null;

  return (
    <Backdrop
      open={open}
      sx={{ zIndex: (theme) => theme.zIndex.modal, px: 2 }}
    >
      <Paper
        role="dialog"
        aria-labelledby="payment-summary-title"
        sx={{ width: '100%', maxWidth: 420, p: 3 }}
      >
        <Stack spacing={1.5}>
          <Typography id="payment-summary-title" component="h2" variant="h6">
            Resumen de pago
          </Typography>

          {quoteState.status === RequestStatus.loading ||
          quoteState.status === RequestStatus.idle ? (
            <CircularProgress aria-label="Calculando el resumen" />
          ) : null}

          {quoteState.status === RequestStatus.error ? (
            <Typography>{quoteState.message}</Typography>
          ) : null}

          {quote ? (
            <>
              <SummaryRow
                label="Subtotal (IVA incluido)"
                value={formatCop(quote.subtotalInCents)}
              />
              <SummaryRow label="IVA" value={formatCop(quote.taxInCents)} />
              <SummaryRow
                label="Tarifa base"
                value={formatCop(quote.baseFeeInCents)}
              />
              <SummaryRow
                label="Tarifa de envío"
                value={formatCop(quote.deliveryFeeInCents)}
              />
              <SummaryRow label="Total" value={formatCop(quote.totalInCents)} />
            </>
          ) : null}

          <Button
            fullWidth
            variant="contained"
            disabled={!canPay}
          >
            Pagar
          </Button>
          <Button
            fullWidth
            onClick={() => {
              if (checkout.productId) {
                dispatch(
                  startDelivery({
                    productId: checkout.productId,
                    quantity: checkout.quantity,
                  }),
                );
              }
            }}
          >
            Volver
          </Button>
        </Stack>
      </Paper>
    </Backdrop>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
      <Typography>{label}</Typography>
      <Typography>{value}</Typography>
    </Stack>
  );
}
