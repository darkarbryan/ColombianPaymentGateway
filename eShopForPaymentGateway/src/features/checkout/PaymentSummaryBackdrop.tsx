import { useEffect, useState } from 'react';
import {
  Backdrop,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import type { AppDispatch, RootState } from '../../app/store';
import { getPaymentWidget } from '../../infrastructure/widget/browser-payment-widget';
import { formatCop } from '../../shared/format-cop';
import { RequestStatus } from '../../shared/request-status';
import { registerPaymentTransaction } from '../transactions/payment-api';
import {
  CheckoutStep,
  rememberCheckout,
  rememberOrderRequestKey,
  startDelivery,
} from './checkout-slice';
import { checkoutErrorMessage, createCheckout } from './create-checkout';
import { clearQuote, loadQuote } from './quote-slice';

export function PaymentSummaryBackdrop() {
  const dispatch = useDispatch<AppDispatch>();
  const checkout = useSelector((state: RootState) => state.checkout);
  const quoteState = useSelector((state: RootState) => state.quote);
  const navigate = useNavigate();
  const open = checkout.step === CheckoutStep.summary;
  const [paying, setPaying] = useState(false);
  const [payMessage, setPayMessage] = useState('');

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
  const canPay =
    quoteState.status === RequestStatus.ready && quote !== null && !paying;

  async function pay() {
    if (!checkout.productId || !checkout.delivery || paying) {
      return;
    }
    setPaying(true);
    setPayMessage('');
    const orderRequestKey = checkout.orderRequestKey ?? crypto.randomUUID();
    dispatch(rememberOrderRequestKey(orderRequestKey));
    try {
      const created = await createCheckout({
        orderRequestKey,
        productId: checkout.productId,
        quantity: checkout.quantity,
        delivery: checkout.delivery,
      });
      dispatch(
        rememberCheckout({
          orderRequestKey,
          paymentReference: created.reference,
        }),
      );
      const widgetResult = await getPaymentWidget().open({
        publicKey: created.publicKey,
        currency: created.currency,
        amountInCents: created.amountInCents,
        reference: created.reference,
        integritySignature: created.integritySignature,
        expiresAt: created.expiresAt,
        taxInCents: created.taxInCents,
      });
      if (!widgetResult.transactionId) {
        setPayMessage('El pago sigue pendiente. Puedes intentarlo de nuevo.');
        return;
      }
      await registerPaymentTransaction(
        created.reference,
        widgetResult.transactionId,
      );
      navigate(`/payments/${created.reference}`);
    } catch (error) {
      setPayMessage(checkoutErrorMessage(error));
    } finally {
      setPaying(false);
    }
  }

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

          {payMessage ? <Typography>{payMessage}</Typography> : null}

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
            onClick={() => {
              void pay();
            }}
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
