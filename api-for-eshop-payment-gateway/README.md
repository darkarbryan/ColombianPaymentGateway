# API de la tienda

Backend hexagonal de la tienda. Calcula montos, reserva stock, firma el checkout y confirma el pago con la Pasarela de pagos colombiana.

El modelo de datos está en [`docs/data-model.md`](../docs/data-model.md). El contrato publicado está en Swagger.

## Requisitos

- Node.js 22 o superior
- pnpm
- Docker

## Variables de entorno

Copia `.env.example` a `.env`. No versiones `.env`. Las URLs y llaves de la pasarela viven solo en ese archivo.

| Variable | Uso |
|---|---|
| `PORT` | Puerto HTTP. Por defecto `3000` |
| `CORS_ORIGIN` | Origen permitido del frontend |
| `DATABASE_URL` | Postgres. En local: `postgres://eshop:eshop@localhost:5433/eshop` |
| `PAYMENT_GATEWAY_BASE_URL` | URL base de Sandbox |
| `PAYMENT_GATEWAY_MERCHANT_INFO_PATH` | Ruta de información del comercio |
| `PAYMENT_GATEWAY_TRANSACTION_PATH` | Ruta para consultar una transacción |
| `PAYMENT_GATEWAY_PUBLIC_KEY` | Llave pública del Widget |
| `PAYMENT_GATEWAY_PRIVATE_KEY` | Llave privada para consultar transacciones |
| `PAYMENT_GATEWAY_INTEGRITY_SECRET` | Secreto de la firma de integridad |
| `PAYMENT_GATEWAY_EVENTS_SECRET` | Reservado para el webhook, fuera de este ciclo |

## Base de datos

Desde esta carpeta:

```bash
docker compose up -d postgres
pnpm install
pnpm db:reset
```

`pnpm db:reset` borra el esquema, aplica las migraciones y carga el seed. Arrancar la API no crea tablas. Para solo migrar: `pnpm migration:run`. Para repetir el seed: `pnpm seed`.

El seed deja el producto `8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a` con precio `11900000` centavos y stock `20`.

## Cómo correr la API

```bash
pnpm run start
```

Comprueba:

- `GET http://localhost:3000/api/v1/health`
- `GET http://localhost:3000/api/v1/health/payment-gateway`
- Swagger: `http://localhost:3000/api/docs`

También puedes levantar API y Postgres con `docker compose up --build`. En ese caso Postgres usa la red interna del compose.

## Contrato

| Método | Ruta | Propósito |
|---|---|---|
| `GET` | `/api/v1/health` | Salud de la API y de Postgres |
| `GET` | `/api/v1/health/payment-gateway` | Salud de la pasarela |
| `GET` | `/api/v1/products/:productId` | Producto, precio y stock disponible |
| `GET` | `/api/v1/departments` | Departamentos activos |
| `GET` | `/api/v1/departments/:departmentId/cities` | Ciudades activas del departamento |
| `POST` | `/api/v1/checkouts/quote` | Cotiza el desglose sin reservar stock |
| `POST` | `/api/v1/checkouts` | Crea el checkout y reserva stock |
| `PATCH` | `/api/v1/payments/:reference` | Registra el id de la transacción del Widget |
| `GET` | `/api/v1/payments/:reference` | Estado del pago |

Los errores al cliente responden `code`, `message` y `correlationId`. El detalle técnico queda en `application_error`.

## Tests y cobertura

```bash
pnpm run test
pnpm run test:cov
pnpm run test:e2e
```

Resultado de `pnpm run test:cov`:

| Métrica | Cobertura |
|---|---|
| Statements | 96.2% |
| Branches | 80.94% |
| Functions | 94.32% |
| Lines | 95.92% |

El umbral del proyecto es 80% en las cuatro métricas.
