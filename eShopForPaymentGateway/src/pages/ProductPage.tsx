import { useEffect, useState } from 'react';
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
import { startDelivery } from '../features/checkout/checkout-slice';
import { DeliveryFormDialog } from '../features/checkout/DeliveryFormDialog';
import { PaymentSummaryBackdrop } from '../features/checkout/PaymentSummaryBackdrop';
import { checkHealth, HealthStatus } from '../features/health/health-slice';
import { QuantitySelector } from '../features/products/QuantitySelector';
import { useProduct } from '../features/products/use-product';
import { formatCop } from '../shared/format-cop';
import { RequestStatus } from '../shared/request-status';

export function ProductPage() {
  const { productId = '' } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const health = useSelector((state: RootState) => state.health);
  const products = useProduct(productId);
  const [quantity, setLocalQuantity] = useState(1);

  useEffect(() => {
    void dispatch(checkHealth());
  }, [dispatch]);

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
      {health.status !== HealthStatus.ready ? (
        <Typography sx={{ mb: 2 }}>{health.message}</Typography>
      ) : null}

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
                onChange={setLocalQuantity}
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
