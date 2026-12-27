import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  CircularProgress,
  Typography,
} from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import type { AppDispatch, RootState } from '../app/store';
import { setQuantity, startDelivery } from '../features/checkout/checkout-slice';
import { DeliveryFormDialog } from '../features/checkout/DeliveryFormDialog';
import { PaymentSummaryBackdrop } from '../features/checkout/PaymentSummaryBackdrop';
import { HealthToast } from '../features/health/HealthToast';
import { checkHealth, HealthStatus } from '../features/health/health-slice';
import { loadProduct } from '../features/products/products-slice';
import { QuantitySelector } from '../features/products/QuantitySelector';
import { useProduct } from '../features/products/use-product';
import { formatCop } from '../shared/format-cop';
import { RequestStatus } from '../shared/request-status';

export function ProductPage() {
  const { productId = '' } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const health = useSelector((state: RootState) => state.health);
  const checkout = useSelector((state: RootState) => state.checkout);
  const products = useProduct(productId);
  const healthWasUnavailable = useRef(false);
  const [quantity, setLocalQuantity] = useState(() =>
    checkout.productId === null || checkout.productId === productId
      ? checkout.quantity
      : 1,
  );

  function changeQuantity(nextQuantity: number) {
    setLocalQuantity(nextQuantity);
    dispatch(setQuantity(nextQuantity));
  }

  useEffect(() => {
    void dispatch(checkHealth());
  }, [dispatch]);

  useEffect(() => {
    if (
      health.status === HealthStatus.ready ||
      health.status === HealthStatus.checking ||
      health.status === HealthStatus.idle
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void dispatch(checkHealth());
    }, 5000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [dispatch, health.status]);

  useEffect(() => {
    if (
      health.status === HealthStatus.serviceUnavailable ||
      health.status === HealthStatus.providerUnavailable
    ) {
      healthWasUnavailable.current = true;
    }
    if (!healthWasUnavailable.current || health.status !== HealthStatus.ready) {
      return;
    }
    if (products.status === RequestStatus.error) {
      healthWasUnavailable.current = false;
      void dispatch(loadProduct(productId));
      return;
    }
    if (products.status === RequestStatus.ready) {
      healthWasUnavailable.current = false;
    }
  }, [dispatch, health.status, productId, products.status]);

  const product = products.product;
  const outOfStock = (product?.availableStock ?? 0) < 1;
  const canPay =
    health.status === HealthStatus.ready &&
    products.status === RequestStatus.ready &&
    !outOfStock &&
    quantity >= 1 &&
    quantity <= (product?.availableStock ?? 0);

  return (
    <Box
      sx={{
        minHeight: '100svh',
        px: 2,
        py: 3,
        maxWidth: 480,
        mx: 'auto',
      }}
    >
      <HealthToast />

      {products.status === RequestStatus.loading ||
      products.status === RequestStatus.idle ? (
        <CircularProgress aria-label="Cargando producto" />
      ) : null}

      {products.status === RequestStatus.error ? (
        <Typography>{products.message}</Typography>
      ) : null}

      {product ? (
        <Card>
          <CardMedia
            component="img"
            image={product.imageUrl}
            alt={product.name}
            sx={{ width: '100%', height: 240, objectFit: 'cover' }}
          />
          <CardContent>
            <Typography component="h1" variant="h5">
              {product.name}
            </Typography>
            <Typography sx={{ mt: 1 }}>{product.description}</Typography>
            <Typography sx={{ mt: 2 }} variant="h6">
              {formatCop(product.priceInCents)}
            </Typography>
            <Typography sx={{ mt: 1 }}>
              {outOfStock
                ? 'Sin unidades disponibles'
                : `${product.availableStock} disponibles`}
            </Typography>
            <Box sx={{ mt: 2 }}>
              <QuantitySelector
                quantity={quantity}
                maxQuantity={product.availableStock}
                disabled={outOfStock}
                onChange={changeQuantity}
              />
            </Box>
            <Button
              fullWidth
              variant="contained"
              sx={{ mt: 3 }}
              disabled={!canPay}
              onClick={() =>
                dispatch(startDelivery({ productId: product.id, quantity }))
              }
            >
              Pagar con tarjeta de crédito
            </Button>
          </CardContent>
        </Card>
      ) : null}
      <DeliveryFormDialog />
      <PaymentSummaryBackdrop />
    </Box>
  );
}
