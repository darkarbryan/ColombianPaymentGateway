# Tienda con checkout y Pasarela de pagos colombiana

Sistema de la prueba técnica: una API NestJS y una SPA React para comprar un producto, pagar con tarjeta en el Widget y consultar el resultado.

La documentación de arquitectura, decisiones y flujo está en [`docs/`](docs/).

## Requisitos

- Node.js 22 o superior
- pnpm
- Docker, para Postgres

## Arranque local

1. Levanta Postgres:

```bash
cd api-for-eshop-payment-gateway
docker compose up -d postgres
```

2. Copia `api-for-eshop-payment-gateway/.env.example` a `.env` y completa las variables de la pasarela. No subas ese archivo.

3. Recrea la base y arranca la API:

```bash
pnpm install
pnpm db:reset
pnpm run start
```

4. En otra terminal, copia `eShopForPaymentGateway/.env.example` a `.env`, completa `VITE_WIDGET_SCRIPT_URL` y arranca el frontend:

```bash
cd eShopForPaymentGateway
pnpm install
pnpm dev
```

La tienda queda en `http://localhost:5173`. La API queda en `http://localhost:3000`. El contrato está en `http://localhost:3000/api/docs`.

## Documentación por aplicación

- API: [`api-for-eshop-payment-gateway/README.md`](api-for-eshop-payment-gateway/README.md)
- Frontend: [`eShopForPaymentGateway/README.md`](eShopForPaymentGateway/README.md)
- Modelo de datos: [`docs/data-model.md`](docs/data-model.md)
