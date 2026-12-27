# Tienda

SPA en React para el flujo de compra: producto, datos de entrega, resumen, Widget y resultado.

## Requisitos

- Node.js 22 o superior
- pnpm
- La API corriendo en `http://localhost:3000`

Sigue primero el README de [`api-for-eshop-payment-gateway`](../api-for-eshop-payment-gateway/README.md).

## Variables de entorno

Copia `.env.example` a `.env`. El frontend solo lee variables `VITE_`.

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL de la API, sin barra final. Ejemplo: `http://localhost:3000` |
| `VITE_WIDGET_SCRIPT_URL` | URL del script del Widget de la Pasarela de pagos colombiana |

No pongas llaves privadas en el frontend. La llave pública llega desde el checkout.

## Cómo correr la app

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:5173`. La ruta inicial lleva al producto del seed.

En Vercel el directorio raíz es esta carpeta. `VITE_API_URL` debe ser la URL pública de la API y el build ocurre con esas variables. `vercel.json` reescribe `/products/...` y `/payments/...` a `index.html` y agrega headers de seguridad.

El botón de pago se habilita cuando los health checks de la API y de la pasarela responden bien. Si recargas el navegador, el checkout recupera el paso guardado. Si hay un pago pendiente, vuelve a la pantalla de resultado.

## Tests y cobertura

```bash
pnpm run test
pnpm run test:cov
```

Resultado de `pnpm run test:cov`:

| Métrica | Cobertura |
|---|---|
| Statements | 89.62% |
| Branches | 82.62% |
| Functions | 91.83% |
| Lines | 89.61% |

El umbral del proyecto es 80% en las cuatro métricas.
