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

## Despliegue

La API y Postgres se publican en Render. La tienda se publica en Vercel.

1. En Render, crea un Blueprint desde este repositorio con [`render.yaml`](render.yaml).
2. Completa las variables secretas de la pasarela. No las subas al repositorio.
3. Espera a que la API responda en `/api/v1/health`.
4. En Vercel, importa el repositorio con directorio raíz `eShopForPaymentGateway`. Define `VITE_API_URL` con la URL pública de la API y `VITE_WIDGET_SCRIPT_URL` con la URL del script del Widget.
5. En Render, pon en `CORS_ORIGIN` la URL pública de Vercel y vuelve a desplegar la API.
6. Abre la URL de Vercel y recorre el checkout.

El plan gratuito suspende la API si no hay tráfico y la base gratuita vence a los 30 días. Al despertar, la primera carga puede tardar. El detalle está en D-021. Los límites por IP y las validaciones están en D-022.

## Documentación por aplicación

- API: [`api-for-eshop-payment-gateway/README.md`](api-for-eshop-payment-gateway/README.md)
- Frontend: [`eShopForPaymentGateway/README.md`](eShopForPaymentGateway/README.md)
- Modelo de datos: [`docs/data-model.md`](docs/data-model.md)
