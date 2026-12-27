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
| `CORS_ORIGIN` | Origen permitido del frontend. En despliegue es la URL de Vercel. Varios orígenes se separan por coma |
| `DATABASE_URL` | Postgres. En local: `postgres://eshop:eshop@localhost:5433/eshop` |
| `DATABASE_SSL` | `true` cuando el Postgres administrado exige TLS. En local queda en `false` |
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

`pnpm db:reset` borra el esquema, aplica las migraciones y carga el seed. Arrancar la API en local no crea tablas. Para solo migrar: `pnpm migration:run`. Para repetir el seed: `pnpm seed`. El seed no reinicia el stock si el producto ya existe.

En el contenedor de despliegue, el arranque ejecuta `deploy-database` y después la API. Ese paso aplica migraciones pendientes y carga el seed.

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

Los errores al cliente responden `code`, `message` y `correlationId`. El detalle técnico de las fallas 5xx queda en `application_error`.

Cada IP puede hacer 120 requests por minuto. Crear un checkout admite 10 por minuto y el health de la pasarela admite 20 por minuto. Si se supera el límite, la respuesta es `RATE_LIMIT_EXCEEDED`.

## Tests y cobertura

```bash
pnpm run test
pnpm run test:cov
pnpm run test:e2e
```

Resultado de `pnpm run test:cov`:

| Métrica | Cobertura |
|---|---|
| Statements | 95.69% |
| Branches | 80.7% |
| Functions | 94.66% |
| Lines | 95.4% |

El umbral del proyecto es 80% en las cuatro métricas.
